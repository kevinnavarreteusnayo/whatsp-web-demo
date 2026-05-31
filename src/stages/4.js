import { setState } from '../storage.js';

export const stageFour = {
  exec({ from, message, state }) {
    const address = state.address;
    const phone = from.split('@');

    state.stage = 5;
    setState(from, state);

    let desserts = '';
    const itens = state.itens;
    itens.map((item, index) => {
      if (index == itens.length - 1) {
        desserts += item.description + '.';
      } else {
        desserts += item.description + ', ';
      }
    });
    const total = state.itens.length;

    return `🔔 *NUEVO PEDIDO*🔔: \n\n📞 Cliente: +${
      phone[0]
    } \n🧁 Sabores: *${desserts}* \n📍 Dirección:*${address}* \n🚚 Tarifa de entrega: *por confirmar*. \n💰 Valor de los pasteles: *${
      total * 6
    },00 reales*. \n⏳ Tiempo de entrega: *50 minutos*. \n🛑 Detalles: *${message}*`;
  },
};
