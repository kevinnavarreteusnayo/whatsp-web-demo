import {
  initialStage,
  stageOne,
  stageTwo,
  stageThree,
  stageFour,
  finalStage,
  acrStage,
} from './stages/index.js';

import { getState, setState } from './storage.js';

export const stages = [
  {
    descricao: 'Bienvenida',
    stage: initialStage,
  },
  {
    descricao: 'Menú',
    stage: stageOne,
  },
  {
    descricao: 'Dirección',
    stage: stageTwo,
  },
  {
    descricao: 'Factura',
    stage: stageThree,
  },
  {
    descricao: 'Nuevo Pedido',
    stage: stageFour,
  },
  {
    descricao: 'Asistente',
    stage: finalStage,
  },
  {
    descricao: 'Recuperación de Carrito Abandonado',
    stage: acrStage,
  },
];

export function getState_wrapper({ from }) {
  return getState(from);
}
