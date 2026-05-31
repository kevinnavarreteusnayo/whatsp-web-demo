import OpenAI from 'openai';

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

/**
 * Extraer intención de pedido del lenguaje natural usando llamadas a funciones de OpenAI
 * @param {string} userMessage - El mensaje en lenguaje natural del usuario
 * @param {object} menuItems - Artículos del menú disponibles
 * @returns {Promise<object|null>} Pedido analizado o null si no es un pedido
 */
export async function parseNaturalLanguageOrder(userMessage, menuItems) {
  const menuDescription = Object.entries(menuItems)
    .map(([id, item]) => `ID ${id}: ${item.description} - ${item.price} reales`)
    .join('\n');

  const tools = [
    {
      type: 'function',
      function: {
        name: 'create_order',
        description: 'Crear un pedido desde la solicitud del cliente. Usar esto cuando el cliente quiere pedir artículos del menú.',
        parameters: {
          type: 'object',
          properties: {
            items: {
              type: 'array',
              description: 'Lista de artículos que el cliente quiere pedir',
              items: {
                type: 'object',
                properties: {
                  id: {
                    type: 'string',
                    description: 'El ID del artículo del menú',
                  },
                  quantity: {
                    type: 'number',
                    description: 'Cuántos de este artículo (predeterminado 1)',
                  },
                  modifications: {
                    type: 'string',
                    description: 'Cualquier modificación como "sin mayonesa", "extra queso", etc.',
                  },
                },
                required: ['id', 'quantity'],
              },
            },
            address: {
              type: 'string',
              description: 'Dirección de entrega si la proporciona el cliente',
            },
          },
          required: ['items'],
        },
      },
    },
    {
      type: 'function',
      function: {
        name: 'not_an_order',
        description: 'Usar esto cuando el mensaje NO es una solicitud de pedido (saludos, preguntas, quejas, etc.)',
        parameters: {
          type: 'object',
          properties: {
            reason: {
              type: 'string',
              description: 'Por qué esto no es un pedido',
            },
          },
          required: ['reason'],
        },
      },
    },
  ];

  const systemPrompt = `Eres un asistente de pedidos inteligente para un bot de entrega por WhatsApp.

MENÚ DISPONIBLE:
${menuDescription}

TU TAREA:
1. Si el usuario quiere PEDIR artículos, usa la función create_order para extraer:
   - Qué artículos quieren (coincidir con IDs del menú usando coincidencia difusa)
   - Cantidades (predeterminado 1 si no se especifica)
   - Cualquier modificación (sin mayonesa, extra queso, etc.)
   - Dirección de entrega si se menciona

2. Si el mensaje NO es un pedido (saludos, preguntas, quejas, verificaciones de estado, etc.), usa not_an_order.

REGLAS DE COINCIDENCIA:
- Coincide artículos flexiblemente: "leche" coincide con "Leche AL Ain", "manzana" coincide con "Manzana", etc.
- Maneja plurales: "manzanas" = "manzana", "tomates" = "tomate"
- Maneja cantidades: "2 manzanas", "dos leches", "un azúcar y una cebolla"
- Si un artículo no coincide con ningún artículo del menú, sáltalo pero procesa los demás
- Sé generoso en la coincidencia - las coincidencias parciales están bien

EJEMPLOS:
- "Quiero 2 leches y una manzana" → create_order con items
- "Envíame tomates y cebollas al Centro" → create_order con address
- "Hola" → not_an_order
- "¿Qué hay en el menú?" → not_an_order
- "¿Dónde está mi pedido?" → not_an_order`;

  try {
    const response = await openai.chat.completions.create({
      model: process.env.OPENAI_MODEL || 'gpt-4o-mini',
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userMessage },
      ],
      tools,
      tool_choice: 'required',
      temperature: 0.1,
    });

    const toolCall = response.choices[0]?.message?.tool_calls?.[0];
    
    if (!toolCall) {
      return null;
    }

    const functionName = toolCall.function.name;
    const args = JSON.parse(toolCall.function.arguments);

    if (functionName === 'create_order' && args.items?.length > 0) {
      return {
        intent: 'new_order',
        items: args.items,
        address: args.address || null,
      };
    }

    return null;
  } catch (error) {
    console.error('Error de API de OpenAI:', error);
    return null;
  }
}

/**
 * Verificar si OpenAI está configurado y disponible
 */
export function isOpenAIConfigured() {
  return !!process.env.OPENAI_API_KEY;
}
