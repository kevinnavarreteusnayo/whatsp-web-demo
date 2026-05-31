import { menu } from '../menu.js';

/**
 * Construir artículos del carrito desde el pedido analizado
 * @param {object} parsedOrder - Pedido del analizador de OpenAI
 * @returns {object} Carrito con artículos validados y total
 */
export function buildCart(parsedOrder) {
  const cartItems = [];
  let total = 0;
  const invalidItems = [];

  for (const item of parsedOrder.items) {
    const menuItem = menu[item.id];
    
    if (menuItem) {
      const quantity = item.quantity || 1;
      
      for (let i = 0; i < quantity; i++) {
        cartItems.push({
          ...menuItem,
          id: item.id,
          modifications: item.modifications || null,
        });
      }
      
      total += menuItem.price * quantity;
    } else {
      invalidItems.push(item.id);
    }
  }

  return {
    items: cartItems,
    total,
    invalidItems,
    address: parsedOrder.address,
  };
}

/**
 * Generar mensaje de resumen del pedido
 * @param {object} cart - Objeto de carrito construido
 * @returns {string} Resumen de pedido formateado
 */
export function generateOrderSummary(cart) {
  if (cart.items.length === 0) {
    return null;
  }

  // Agrupar artículos por descripción para una visualización más limpia
  const grouped = {};
  for (const item of cart.items) {
    const key = item.description + (item.modifications ? ` (${item.modifications})` : '');
    grouped[key] = (grouped[key] || 0) + 1;
  }

  let itemsList = '';
  for (const [name, qty] of Object.entries(grouped)) {
    itemsList += `   • ${qty}x ${name}\n`;
  }

  const pricePerItem = cart.items[0]?.price || 6;
  
  let summary = `🛒 *PEDIDO CONFIRMADO VÍA IA* 🤖\n`;
  summary += `━━━━━━━━━━━━━━━━━━━━━\n\n`;
  summary += `📦 *Artículos:*\n${itemsList}\n`;
  summary += `💰 *Subtotal:* ${cart.total} reales\n`;
  summary += `🚚 *Tarifa de entrega:* por confirmar\n`;

  if (cart.address) {
    summary += `📍 *Dirección:* ${cart.address}\n`;
  }

  summary += `\n━━━━━━━━━━━━━━━━━━━━━\n`;

  return summary;
}

/**
 * Generar el mensaje del siguiente paso basado en la información que tenemos
 * @param {object} cart - Objeto de carrito construido
 * @returns {string} Mensaje del siguiente paso
 */
export function generateNextStepPrompt(cart) {
  if (!cart.address) {
    return `\n🗺️ *Por favor proporciona tu dirección de entrega:*\n(Calle, Número, Barrio)\n\n━━━━━━━━━━━━━━━━━━━━━\n*️⃣ - \`\`\`CANCELAR pedido\`\`\``;
  }

  return `\n✅ *¡Pedido realizado exitosamente!*\n\n🔊 \`\`\`Por favor informa tu método de pago y si necesitarás cambio.\`\`\`\n\n⏳ Un atendente confirmará tu tarifa de entrega pronto.`;
}

/**
 * Verificar si un mensaje parece que podría ser un pedido en lenguaje natural
 * Filtro rápido para evitar llamadas API innecesarias
 * @param {string} message - Mensaje del usuario
 * @returns {boolean} Si intentar análisis NL
 */
export function shouldAttemptNLParsing(message) {
  // Saltar mensajes de un solo dígito/carácter (navegación del menú)
  if (/^[0-9*#]$/.test(message.trim())) {
    return false;
  }

  // Saltar mensajes muy cortos
  if (message.trim().length < 5) {
    return false;
  }

  // Palabras clave que indican pedido
  const orderKeywords = [
    'quiero', 'necesito', 'pedir', 'enviar', 'mandar',
    'quiero', 'necesito', 'pedir', 'enviar', 'mandar',
    'por favor', 'puedo', 'podría', 'me gustaría',
    'entregar', 'entrega', 'comprar', 'compra',
  ];

  // Palabras clave de artículos del menú (del menú)
  const menuKeywords = [
    'leche', 'manzana', 'azúcar', 'cebolla', 'tomate',
    'leite', 'maçã', 'açúcar', 'cebola', 'tomate',
  ];

  const lowerMessage = message.toLowerCase();

  // Verificar palabras clave de intención de pedido
  const hasOrderIntent = orderKeywords.some(kw => lowerMessage.includes(kw));
  
  // Verificar artículos del menú mencionados
  const hasMentionedItems = menuKeywords.some(kw => lowerMessage.includes(kw));

  // Si tiene patrones de cantidad como "2 manzanas" o "dos leches"
  const hasQuantityPattern = /\b(one|two|three|four|five|six|seven|eight|nine|ten|\d+)\s+\w+/i.test(message);

  return hasOrderIntent || hasMentionedItems || hasQuantityPattern;
}
