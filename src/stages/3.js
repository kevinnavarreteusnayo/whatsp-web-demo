import { setState } from '../storage.js';

export const stageThree = {
  async exec({ from, message, client, state }) {
    state.address = message;
    state.stage = 4;

    if (message === '*') {
      state.stage = 0;
      setState(from, state);
      return 'Pedido *CANCELADO* exitosamente. \n ¡Siempre a tiempo!';
    }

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

    setState(from, state);

    await client.sendMessage(
      from,
      { text: `🗒️ *RESUMEN DEL PEDIDO*: \n\n🧁 Sabores: *${desserts}* \n🚚 Tarifa de entrega: *por confirmar*. \n📍 Dirección:*${message}* \n💰 Valor de los pasteles: *${
        total * 6
      },00 reales*. \n⏳ Tiempo de entrega: *50 minutos*. \n\n` +
        '🔊 ```Ahora, informa el método de pago y si necesitarás cambio, por favor.```' }
    );

    return '✅ *¡Hecho, pedido realizado!*\n\nAhora, si aún no conoces el valor de la tarifa de entrega para tu región, lo pasaré a un atendente para que pueda verificar el valor de la *tarifa de entrega*. \n\n⏳ *Espera un minuto*.';
  },
};
