import { db } from './db.js';

/**
 * Obtener estado del usuario de la base de datos
 * Retorna estado predeterminado si el usuario no existe
 */
export function getState(phoneNumber) {
  try {
    const row = db.prepare('SELECT * FROM user_state WHERE phone_number = ?').get(phoneNumber);
    
    if (row) {
      return {
        phone_number: row.phone_number,
        stage: row.stage,
        ...JSON.parse(row.state_data || '{}'),
      };
    }
  } catch (error) {
    console.error(`Error obteniendo estado para ${phoneNumber}:`, error);
  }

  // Retornar estado predeterminado para nuevos usuarios
  return {
    phone_number: phoneNumber,
    stage: 0,
    itens: [],
    address: '',
  };
}

/**
 * Guardar estado del usuario en la base de datos
 */
export function setState(phoneNumber, state) {
  try {
    const { stage, ...stateData } = state;
    const now = Date.now();

    const existing = db.prepare('SELECT phone_number FROM user_state WHERE phone_number = ?').get(phoneNumber);

    if (existing) {
      db.prepare(
        `UPDATE user_state SET stage = ?, state_data = ?, last_updated_at = ? WHERE phone_number = ?`
      ).run(stage, JSON.stringify(stateData), now, phoneNumber);
    } else {
      db.prepare(
        `INSERT INTO user_state (phone_number, stage, state_data, last_updated_at) VALUES (?, ?, ?, ?)`
      ).run(phoneNumber, stage, JSON.stringify(stateData), now);
    }
  } catch (error) {
    console.error(`Error estableciendo estado para ${phoneNumber}:`, error);
  }
}

/**
 * Obtener todos los usuarios actualmente en etapas específicas
 */
export function getUsersByStage(stages) {
  try {
    const placeholders = stages.map(() => '?').join(',');
    const query = `SELECT phone_number FROM user_state WHERE stage IN (${placeholders})`;
    return db.prepare(query).all(...stages);
  } catch (error) {
    console.error('Error obteniendo usuarios por etapa:', error);
    return [];
  }
}

/**
 * Obtener carritos abandonados (usuarios en etapas específicas con actividad antigua)
 */
export function getAbandonedCarts(stageList, timeThreshold) {
  try {
    const placeholders = stageList.map(() => '?').join(',');
    const query = `
      SELECT phone_number FROM user_state
      WHERE stage IN (${placeholders})
      AND last_updated_at < ?
    `;
    return db.prepare(query).all(...stageList, timeThreshold);
  } catch (error) {
    console.error('Error obteniendo carritos abandonados:', error);
    return [];
  }
}

export { db };
