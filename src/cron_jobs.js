import cron from 'node-cron';
import { db } from './db.js';
import { getState, setState } from './storage.js';

export function startCronJobs(client) {
  console.log('🕐 Iniciando trabajos cron para recuperación de carritos abandonados...');

  // Ejecutar cada 10 minutos
  cron.schedule('*/10 * * * *', async () => {
    console.log('🔍 Buscando carritos abandonados...');
    try {
      const ONE_HOUR_AGO = Date.now() - 3600000; // 1 hora en milisegundos
      const carts = db
        .prepare(
          `
        SELECT phone_number FROM user_state
        WHERE stage IN (2, 3)
        AND last_updated_at < ?
      `
        )
        .all(ONE_HOUR_AGO);

      if (carts.length === 0) {
        console.log('✅ No se encontraron carritos abandonados.');
        return;
      }

      console.log(`📦 Se encontraron ${carts.length} carrito(s) abandonado(s). Enviando mensajes de recuperación...`);

      for (const cart of carts) {
        try {
          const state = getState(cart.phone_number);

          if (state.itens && state.itens.length > 0) {
            const items = state.itens.map((i) => i.description).join(', ');
            const message = `👋 Dejaste estos artículos en tu carrito: ${items}. ¿Quieres completar tu pedido?`;

            await client.sendMessage(cart.phone_number, { text: message });
            console.log(`✅ Mensaje de recuperación enviado a ${cart.phone_number}`);

            // Mover usuario a etapa de recuperación de carrito abandonado (etapa 99)
            state.stage = 99;
            setState(cart.phone_number, state);
          }
        } catch (error) {
          console.error(`Error procesando carrito abandonado para ${cart.phone_number}:`, error);
        }
      }
    } catch (error) {
      console.error('Error en trabajo cron de recuperación de carritos abandonados:', error);
    }
  });

  console.log('✅ Trabajos cron iniciados exitosamente!');
}
