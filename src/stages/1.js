import { menu } from '../menu.js';
import { setState } from '../storage.js';
import { neighborhoods } from './neighborhoods.js';

export const stageOne = {
  exec({ from, message, client, state }) {
    if (message === '1') {
      let msg = '🚨  MENÚ  🚨\n\n';

      Object.keys(menu).map((value) => {
        const element = menu[value];
        if (value === '1') {
          msg += `1️⃣ - _${element.description}_ \n`;
        } else if (value === '2') {
          msg += `2️⃣ - _${element.description}_ \n`;
        } else if (value === '3') {
          msg += `3️⃣ - _${element.description}_ \n`;
        } else if (value === '4') {
          msg += `4️⃣ - _${element.description}_ \n`;
        } else if (value === '5') {
          msg += `5️⃣ - _${element.description}_ \n`;
        }
      });

      msg +=
        '\nPara ver los pasteles, *accede*: https://wa.me/c/556884257619\n\n⚠️ ```SOLO UNA OPCIÓN A LA VEZ``` ⚠️\n*Ingresa la OPCIÓN referente al producto que deseas pedir:*';
      state.stage = 2;
      setState(from, state);

      return msg;
    } else if (message === '2') {
      return (
        '\n-----------------------------------\n1️⃣ - ```HACER UN PEDIDO``` \n0️⃣ - ```HABLAR CON ATENDENTE```\n\n' +
        neighborhoods +
        '\n-----------------------------------\n1️⃣ - ```HACER UN PEDIDO``` \n0️⃣ - ```HABLAR CON ATENDENTE``` '
      );
    } else if (message === '0') {
      client.markUnseenMessage(from);

      state.stage = 5;
      setState(from, state);

      return '🔃 Te estoy transfiriendo a un atendente. \n⏳ *Espera un minuto*.';
    }

    return '❌ *Ingresa una opción válida, por favor.*\n⚠️ ```SOLO UNA OPCIÓN A LA VEZ``` ⚠️';
  },
};
