/** Fórmulas de docs/01 §11, para la ayuda "?" de cada indicador. */
export const FORMULAS = {
  serveEff: 'Eficiencia de saque = (aces − errores) / total de saques',
  recPos: 'Recepción positiva % = (# + +) / total de recepciones',
  recPerf: 'Recepción perfecta % = # / total de recepciones',
  recEff: 'Eficiencia de recepción = (# + + − = − /) / total de recepciones',
  kill: 'Kill % = ataques punto (#) / total de ataques',
  attackEff: 'Eficiencia de ataque = (# − = − /) / total de ataques',
  block: 'Puntos de bloqueo = bloqueos #',
  points: 'Puntos = aces + ataques punto + bloqueos punto',
  errors:
    'Errores = errores (=) de saque, recepción, armado, ataque, bloqueo y balón fácil + ataques bloqueados (A/). Las defensas falladas se muestran aparte.',
  balance: 'Balance = puntos − errores',
  sideout: 'Sideout % = rallies ganados cuando sacaba el rival / rallies en que sacaba el rival',
  break: 'Break point % = rallies ganados cuando sacábamos / rallies en que sacábamos',
  phase:
    'K1 (sideout): el ataque sale de una posesión que empezó con recepción, o de la primera posesión cuando sacaba el rival. K2 (transición): cualquier otro.',
  reception: 'Ataques K1 según la recepción previa: buena (# +), regular (!), mala (- /).',
  setter: '% de ataques que salen de cada zona de inicio (sin zona = no se anotó).',
  origin: 'Cómo terminó cada rally ganado por cada lado.',
  progression: 'Marcador después de cada rally.',
} as const;

export type FormulaKey = keyof typeof FORMULAS;
