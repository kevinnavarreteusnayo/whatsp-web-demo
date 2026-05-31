import { setState } from '../storage.js';

export const initialStage = {
  exec({ from, state }) {
    state.stage = 1;
    setState(from, state);

    return '👋 Hola, ¿cómo estás? \n\nSoy Carlos, el *asistente virtual* de YouCloud. \n* ¿puedo ayudarte?* 🙋‍♂️ \n-----------------------------------\n1️⃣ - ```HACER UN PEDIDO``` \n2️⃣ - ```CONSULTAR TARIFA DE ENTREGA```\n0️⃣ - ```HABLAR CON ATENDENTE```';
  },
};
