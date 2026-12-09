import type { EnrichedAction, MatchState, Player } from '../types';
import { attackLine, countEvals, type AttackLine } from './counts';
import { ratio } from './format';

export interface PlayerLine {
  /** `null` = jugador desconocido (o la fila de totales). */
  playerId: string | null;
  serve: { tot: number; err: number; ace: number; eff: number | null };
  reception: {
    tot: number;
    err: number;
    pos: number | null;
    perf: number | null;
    eff: number | null;
  };
  attack: AttackLine;
  block: { pts: number };
  defense: { tot: number; failed: number };
  points: number;
  errors: number;
  balance: number;
}

const ERROR_SKILLS = ['S', 'R', 'E', 'A', 'B', 'F'] as const;

/** Indicadores de un grupo de acciones (docs/01 §11). */
export function lineFor(playerId: string | null, actions: readonly EnrichedAction[]): PlayerLine {
  const s = countEvals(actions, 'S');
  const r = countEvals(actions, 'R');
  const b = countEvals(actions, 'B');
  const d = countEvals(actions, 'D');
  const attack = attackLine(actions);
  const points = s['#'] + attack.pts + b['#'];
  const errors =
    ERROR_SKILLS.reduce((sum, skill) => sum + countEvals(actions, skill)['='], 0) + attack.blocked;
  return {
    playerId,
    serve: { tot: s.tot, err: s['='], ace: s['#'], eff: ratio(s['#'] - s['='], s.tot) },
    reception: {
      tot: r.tot,
      err: r['='],
      pos: ratio(r['#'] + r['+'], r.tot),
      perf: ratio(r['#'], r.tot),
      eff: ratio(r['#'] + r['+'] - r['='] - r['/'], r.tot),
    },
    attack,
    block: { pts: b['#'] },
    defense: { tot: d.tot, failed: d['='] },
    points,
    errors,
    balance: points - errors,
  };
}

/**
 * Una fila por jugador con al menos una acción (por número; el desconocido al final)
 * y la fila de totales del equipo.
 */
export function playerStats(
  actions: readonly EnrichedAction[],
  players: readonly Player[],
): { rows: PlayerLine[]; total: PlayerLine } {
  const groups = new Map<string | null, EnrichedAction[]>();
  for (const a of actions) {
    const list = groups.get(a.event.playerId) ?? [];
    list.push(a);
    groups.set(a.event.playerId, list);
  }
  const numberOf = (id: string | null) =>
    id === null ? Infinity : (players.find((p) => p.id === id)?.number ?? Infinity - 1);
  const rows = [...groups.entries()]
    .sort(([a], [b]) => numberOf(a) - numberOf(b))
    .map(([id, list]) => lineFor(id, list));
  return { rows, total: lineFor(null, actions) };
}

export interface PlayerPerformance {
  playerId: string;
  /** Un elemento por set jugado (terminado o en curso), aunque el jugador no tenga acciones en él. */
  bySet: { setNumber: number; line: PlayerLine }[];
  /** Todo el partido. */
  match: PlayerLine;
}

/** Rendimiento de un jugador por set y en todo el partido. */
export function playerPerformance(state: MatchState, playerId: string): PlayerPerformance {
  const mine = state.actions.filter((a) => a.event.playerId === playerId);
  const setNumbers = state.sets.map((s) => s.setNumber);
  if (state.currentSet && !setNumbers.includes(state.currentSet.setNumber)) {
    setNumbers.push(state.currentSet.setNumber);
  }
  return {
    playerId,
    bySet: setNumbers.map((setNumber) => ({
      setNumber,
      line: lineFor(
        playerId,
        mine.filter((a) => a.setNumber === setNumber),
      ),
    })),
    match: lineFor(playerId, mine),
  };
}
