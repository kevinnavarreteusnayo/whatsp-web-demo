import { setState } from "../storage.js";

/**
 * Etapa de Recuperación de Carrito Abandonado (ACR)
 * Enviado automáticamente a usuarios que no han completado el pago
 */
export const acrStage = {
  exec({ from, message, state }) {
    // Usuario responde al mensaje de carrito abandonado
    // Verificar si quieren continuar o cancelar

    if (message === "*") {
      // Cancelar - reiniciar a etapa inicial
      state.stage = 0;
      state.itens = [];
      state.address = "";
      setState(from, state);
      return "🔴 Pedido cancelado. ¡Empezando de nuevo!\n\n1️⃣ - ```HACER UN PEDIDO``` \n2️⃣ - ```CONSULTAR TARIFA DE ENTREGA```\n0️⃣ - ```HABLAR CON ATENDENTE```";
    }

    // Usuario quiere continuar con el pago
    state.stage = 2;
    setState(from, state);
    return "¡Genial! Puedes continuar tu pedido. Escribe #️⃣ para finalizar o *️⃣ para cancelar.";
  },
};
