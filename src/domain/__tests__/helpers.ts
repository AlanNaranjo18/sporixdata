import type {
  Evaluation,
  Kind,
  Lineup,
  Match,
  MatchEvent,
  Player,
  Side,
  Skill,
  Zone,
} from '../types';

const TS = '2026-12-08T12:00:00.000Z';
let counter = 0;
const nextId = (): string => `e${++counter}`;

/** Plantilla del fixture de piso (docs/05): id = `n` + número. */
export const INDOOR_PLAYERS: Player[] = [
  { id: 'n1', number: 1, name: 'Uno', role: 'S' },
  { id: 'n2', number: 2, name: 'Dos', role: 'OH' },
  { id: 'n3', number: 3, name: 'Tres', role: 'MB' },
  { id: 'n4', number: 4, name: 'Cuatro', role: 'OPP' },
  { id: 'n5', number: 5, name: 'Cinco', role: 'OH' },
  { id: 'n6', number: 6, name: 'Seis', role: 'MB' },
  { id: 'n7', number: 7, name: 'Siete', role: 'S' },
  { id: 'n8', number: 8, name: 'Ocho', role: 'OH' },
  { id: 'n10', number: 10, name: 'Diez', role: 'L' },
];

export const FIXTURE_LINEUP: Lineup = ['n1', 'n2', 'n3', 'n4', 'n5', 'n6'];

export interface IndoorMatchOptions {
  setPoints?: 25 | 21;
  /** Si es `null`, no se agrega el `setStart` inicial. */
  firstServe?: Side | null;
}

/** Partido de piso con el fixture de docs/05: un `setStart` del set 1 seguido de `events`. */
export function buildIndoorMatch(events: MatchEvent[], options: IndoorMatchOptions = {}): Match {
  const firstServe = options.firstServe === undefined ? 'us' : options.firstServe;
  const start: MatchEvent[] = firstServe === null ? [] : [setStart(1, firstServe)];
  return {
    id: 'm1',
    schemaVersion: 1,
    modality: 'indoor',
    date: '2026-12-08',
    opponentName: 'Rival',
    competition: 'Liga',
    setPoints: options.setPoints ?? 25,
    players: INDOOR_PLAYERS,
    events: [...start, ...events],
    createdAt: TS,
    updatedAt: TS,
  };
}

export function setStart(
  setNumber: number,
  firstServe: Side,
  overrides: { lineup?: Lineup; setterId?: string; liberoIds?: string[] } = {},
): MatchEvent {
  return {
    id: nextId(),
    ts: TS,
    type: 'setStart',
    setNumber,
    firstServe,
    lineup: overrides.lineup ?? FIXTURE_LINEUP,
    setterId: overrides.setterId ?? 'n1',
    liberoIds: overrides.liberoIds ?? ['n10'],
  };
}

export interface ActionExtras {
  kind?: Kind;
  startZone?: Zone;
  endZone?: Zone;
  id?: string;
}

/** `act('S', 'n1', '+')` = acción de n1, fundamento S, evaluación `+`. */
export function act(
  skill: Skill,
  playerId: string | null,
  evaluation: Evaluation,
  extras: ActionExtras = {},
): MatchEvent {
  const { id, ...rest } = extras;
  return { id: id ?? nextId(), ts: TS, type: 'action', playerId, skill, evaluation, ...rest };
}

export const er = (): MatchEvent => ({ id: nextId(), ts: TS, type: 'opponentError' });

export const pr = (
  how: 'attack' | 'serve' | 'block' | 'other' = 'other',
  zones: { startZone?: Zone; endZone?: Zone } = {},
): MatchEvent => ({
  id: nextId(),
  ts: TS,
  type: 'opponentPoint',
  how,
  ...zones,
});

export const sub = (outId: string, inId: string): MatchEvent => ({
  id: nextId(),
  ts: TS,
  type: 'substitution',
  outId,
  inId,
});

export const liberoIn = (liberoId: string, replacedId: string): MatchEvent => ({
  id: nextId(),
  ts: TS,
  type: 'liberoIn',
  liberoId,
  replacedId,
});

export const liberoOut = (liberoId: string): MatchEvent => ({
  id: nextId(),
  ts: TS,
  type: 'liberoOut',
  liberoId,
});

export const setterChange = (playerId: string): MatchEvent => ({
  id: nextId(),
  ts: TS,
  type: 'setterChange',
  playerId,
});

export const timeout = (side: Side): MatchEvent => ({
  id: nextId(),
  ts: TS,
  type: 'timeout',
  side,
});

export const scoreCorrection = (us: number, them: number): MatchEvent => ({
  id: nextId(),
  ts: TS,
  type: 'scoreCorrection',
  us,
  them,
});

export const lineupCorrection = (fields: {
  lineup?: Lineup;
  servingSide?: Side;
  servingOrder?: [string, string];
}): MatchEvent => ({
  id: nextId(),
  ts: TS,
  type: 'lineupCorrection',
  ...fields,
});

export const setEnd = (): MatchEvent => ({
  id: nextId(),
  ts: TS,
  type: 'setEnd',
  reason: 'manual',
});

export const codes = (diagnostics: { code: string }[]): string[] => diagnostics.map((d) => d.code);

/** Pareja del fixture de playa (docs/05): n2 y n5. */
export const BEACH_PLAYERS: Player[] = INDOOR_PLAYERS.filter((p) => p.id === 'n2' || p.id === 'n5');
export const BEACH_ORDER: [string, string] = ['n2', 'n5'];

export function beachSetStart(
  setNumber: number,
  firstServe: Side,
  servingOrder: [string, string] = BEACH_ORDER,
): MatchEvent {
  return { id: nextId(), ts: TS, type: 'setStart', setNumber, firstServe, servingOrder };
}

/** Partido de playa con el fixture de docs/05: `setStart` del set 1 seguido de `events`. */
export function buildBeachMatch(
  events: MatchEvent[],
  options: { firstServe?: Side | null } = {},
): Match {
  const firstServe = options.firstServe === undefined ? 'us' : options.firstServe;
  return {
    id: 'b1',
    schemaVersion: 1,
    modality: 'beach',
    date: '2026-12-09',
    opponentName: 'Rival',
    competition: 'Playa',
    setPoints: 21,
    players: BEACH_PLAYERS,
    events: [...(firstServe === null ? [] : [beachSetStart(1, firstServe)]), ...events],
    createdAt: TS,
    updatedAt: TS,
  };
}
