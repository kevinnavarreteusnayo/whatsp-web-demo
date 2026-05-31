import { parseNaturalLanguageOrder, isOpenAIConfigured } from './openai.js';
import { buildCart, generateOrderSummary, generateNextStepPrompt, shouldAttemptNLParsing } from './parser.js';
import { menu } from '../menu.js';
import { setState } from '../storage.js';

/**
 * Procesador de Pedidos en Lenguaje Natural
 * Intercepta mensajes antes del enrutador por etapas para detectar y procesar pedidos en lenguaje natural
 */
export class NLOrderProcessor {
  constructor() {
    this.enabled = isOpenAIConfigured();
    
    if (this.enabled) {
      console.log('🤖 El procesamiento de pedidos en lenguaje natural con IA está ACTIVADO');
    } else {
      console.log('⚠️  El procesamiento de pedidos en lenguaje natural con IA está DESACTIVADO (sin OPENAI_API_KEY)');
    }
  }

  /**
   * Procesar un mensaje y verificar si es un pedido en lenguaje natural
   * @param {object} params - Parámetros del mensaje
   * @returns {Promise<object|null>} Objeto de respuesta o null para continuar al enrutador por etapas
   */
  async process({ from, message, client, state }) {
    // Saltar si el procesamiento NL está desactivado
    if (!this.enabled) {
      return null;
    }

    // Saltar si el usuario está en ciertas etapas donde NL no tiene sentido
    // Etapa 4+ = pedido ya realizado, Etapa 5 = hablando con atendente
    if (state.stage >= 4) {
      return null;
    }

    // Filtro rápido para evitar llamadas API innecesarias
    if (!shouldAttemptNLParsing(message)) {
      return null;
    }

    console.log(`🔍 Intentando análisis NL para: "${message}"`);

    try {
      // Llamar a OpenAI para analizar el mensaje
      const parsedOrder = await parseNaturalLanguageOrder(message, menu);

      if (!parsedOrder) {
        console.log('📝 No detectado como pedido, pasando al enrutador por etapas');
        return null;
      }

      console.log('✅ Pedido detectado:', JSON.stringify(parsedOrder, null, 2));

      // Construir el carrito desde el pedido analizado
      const cart = buildCart(parsedOrder);

      if (cart.items.length === 0) {
        console.log('⚠️ No se encontraron artículos válidos, pasando al enrutador por etapas');
        return null;
      }

      // Actualizar estado del usuario con el carrito
      state.itens = cart.items;
      
      if (cart.address) {
        // Pedido completo con dirección - ir a etapa de confirmación
        state.address = cart.address;
        state.stage = 4;
        setState(from, state);

        const summary = generateOrderSummary(cart);
        const nextStep = generateNextStepPrompt(cart);

        // Enviar resumen del pedido
        await client.sendMessage(from, { text: summary });

        return {
          handled: true,
          response: nextStep,
        };
      } else {
        // Pedido sin dirección - necesitar recopilar dirección
        state.stage = 3;
        setState(from, state);

        const summary = generateOrderSummary(cart);
        const nextStep = generateNextStepPrompt(cart);

        return {
          handled: true,
          response: summary + nextStep,
        };
      }
    } catch (error) {
      console.error('Error en procesamiento NL:', error);
      return null; // Volver al enrutador por etapas en caso de error
    }
  }

  /**
   * Verificar si el procesador está activado
   */
  isEnabled() {
    return this.enabled;
  }
}

// Instancia singleton
let processorInstance = null;

/**
 * Obtener la instancia del Procesador de Pedidos NL
 * @returns {NLOrderProcessor}
 */
export function getNLProcessor() {
  if (!processorInstance) {
    processorInstance = new NLOrderProcessor();
  }
  return processorInstance;
}

/**
 * Procesar un mensaje a través del pipeline NL
 * Función de conveniencia para server.js
 */
export async function processNaturalLanguage(params) {
  const processor = getNLProcessor();
  return processor.process(params);
}
