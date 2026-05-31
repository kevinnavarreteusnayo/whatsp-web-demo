import { menu } from '../menu.js';
import { setState } from '../storage.js';

export const stageTwo = {
  exec({ from, message, state }) {
    const order =
      '\n-----------------------------------\n#️⃣ - ```FINALIZAR pedido``` \n*️⃣ - ```CANCELAR pedido```';
    if (message === '*') {
      state.stage = 0;
      state.itens = [];
      setState(from, state);

      return '🔴 Pedido *CANCELADO* exitosamente.\n\n ```¡Siempre a tiempo!```';
    } else if (message === '#') {
      state.stage = 3;
      setState(from, state);

      return (
        '🗺️ Ahora ingresa la *DIRECCIÓN*. \n ( ```Calle, Número, Barrio``` ) \n\n ' +
        '\n-----------------------------------\n*️⃣ - ```CANCELAR pedido```'
      );
    } else {
      if (!menu[message]) {
        return `❌ *Código inválido, vuelve a escribir!* \n\n ${order}`;
      }
    }

    state.itens.push(menu[message]);
    setState(from, state);

    return (
      `✅ *${menu[message].description}* agregado exitosamente! \n\n` +
      '```Ingresa otra opción```: \n\n' +
      order
    );
  },
};
