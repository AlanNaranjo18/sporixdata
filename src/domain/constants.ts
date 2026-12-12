import type { Evaluation, Kind, Modality, Role, Skill } from './types';

export const SKILLS: readonly Skill[] = ['S', 'R', 'E', 'A', 'B', 'D', 'F'];
export const EVALUATIONS: readonly Evaluation[] = ['#', '+', '!', '-', '/', '='];
export const KINDS: readonly Kind[] = ['Q', 'M', 'H', 'T', 'O'];

/** docs/01 §3: S, R, A, D, F → `# + ! - / =`; E y B → `# + ! - =`. */
export const ALLOWED_EVALS: Record<Skill, readonly Evaluation[]> = {
  S: EVALUATIONS,
  R: EVALUATIONS,
  E: ['#', '+', '!', '-', '='],
  A: EVALUATIONS,
  B: ['#', '+', '!', '-', '='],
  D: EVALUATIONS,
  F: EVALUATIONS,
};

/** docs/01 §2. */
export const KINDS_BY_SKILL: Record<Skill, readonly Kind[]> = {
  S: ['Q', 'M', 'H'],
  R: [],
  E: [],
  A: ['H', 'M', 'Q', 'T', 'O'],
  B: [],
  D: [],
  F: [],
};

export const SKILL_LABELS: Record<Skill, string> = {
  S: 'Saque',
  R: 'Recepción',
  E: 'Armado',
  A: 'Ataque',
  B: 'Bloqueo',
  D: 'Defensa',
  F: 'Balón fácil',
};

export const KIND_LABELS: Record<Skill, Partial<Record<Kind, string>>> = {
  S: { Q: 'Salto potencia', M: 'Salto flotado', H: 'Flotado parado' },
  R: {},
  E: {},
  A: { H: 'Alta', M: 'Media', Q: 'Rápida', T: 'Tensa', O: 'Otra' },
  B: {},
  D: {},
  F: {},
};

/** Etiquetas cortas de los botones de tipo en la pantalla de registro. */
export const KIND_BUTTON_LABELS: Record<Skill, Partial<Record<Kind, string>>> = {
  ...KIND_LABELS,
  S: { Q: 'Potencia', M: 'Salto flotado', H: 'Parado' },
};

/** Etiquetas de los botones de evaluación (docs/01 §3). */
export const EVALUATION_LABELS: Record<Skill, Partial<Record<Evaluation, string>>> = {
  S: { '#': 'Ace', '+': 'Positivo', '!': 'Neutro', '-': 'Negativo', '/': 'Devuelta', '=': 'Error' },
  R: {
    '#': 'Perfecta',
    '+': 'Buena',
    '!': 'Regular',
    '-': 'Mala',
    '/': 'Pasa al rival',
    '=': 'Error',
  },
  E: { '#': 'Perfecto', '+': 'Bueno', '!': 'Regular', '-': 'Malo', '=': 'Error' },
  A: {
    '#': 'Punto',
    '+': 'Positivo',
    '!': 'Cubierto',
    '-': 'Negativo',
    '/': 'Bloqueado',
    '=': 'Error',
  },
  B: {
    '#': 'Punto',
    '+': 'Toque a favor',
    '!': 'Toque neutro',
    '-': 'Toque en contra',
    '=': 'Error',
  },
  D: {
    '#': 'Perfecta',
    '+': 'Buena',
    '!': 'Regular',
    '-': 'Mala',
    '/': 'Pasa al rival',
    '=': 'Error',
  },
  F: {
    '#': 'Perfecta',
    '+': 'Buena',
    '!': 'Regular',
    '-': 'Mala',
    '/': 'Pasa al rival',
    '=': 'Error',
  },
};

export const MAX_SUBS_PER_SET = 6;

export interface MatchFormat {
  setsToWin: number;
  decisiveSetPoints: number;
  maxTimeoutsPerSet: number;
}

/** docs/01 §7 y §8. */
export const MATCH_FORMATS: Record<Modality, MatchFormat> = {
  indoor: { setsToWin: 3, decisiveSetPoints: 15, maxTimeoutsPerSet: 2 },
  beach: { setsToWin: 2, decisiveSetPoints: 15, maxTimeoutsPerSet: 1 },
};

export const BEACH_SET_POINTS = 21;
export const MIN_POINT_DIFFERENCE = 2;

export const ROLES: readonly Role[] = ['S', 'OH', 'MB', 'OPP', 'L', 'U'];

export const ROLE_LABELS: Record<Role, string> = {
  S: 'Armador',
  OH: 'Punta',
  MB: 'Central',
  OPP: 'Opuesto',
  L: 'Líbero',
  U: 'Universal',
};

export const MIN_JERSEY_NUMBER = 0;
export const MAX_JERSEY_NUMBER = 99;
