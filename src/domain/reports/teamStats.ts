import type { MatchState, PointType, Rally, Side } from '../types';

export interface WonOf {
  won: number;
  tot: number;
}

export interface SideoutBreak {
  sideout: WonOf;
  break: WonOf;
  /** Piso: por rotación al inicio del rally, en orden ascendente. */
  byRotation: { rotation: number; sideout: WonOf; break: WonOf }[];
  /** Playa: break por sacador, en el orden en que sacó cada uno por primera vez. */
  byServer: ({ server: string | null } & WonOf)[];
}

const add = (w: WonOf, won: boolean) => {
  w.tot++;
  if (won) w.won++;
};

/** Sideout % y break point % (docs/01 §11). Recibe rallies cerrados. */
export function sideoutBreak(rallies: readonly Rally[]): SideoutBreak {
  const result: SideoutBreak = {
    sideout: { won: 0, tot: 0 },
    break: { won: 0, tot: 0 },
    byRotation: [],
    byServer: [],
  };
  const byRot = new Map<number, { sideout: WonOf; break: WonOf }>();
  const byServer = new Map<string | null, WonOf>();
  for (const r of rallies) {
    const key = r.servingSide === 'them' ? 'sideout' : 'break';
    const won = r.winner === 'us';
    add(result[key], won);
    if (r.servingSide === 'us' && r.rotation === null) {
      const entry = byServer.get(r.server) ?? { won: 0, tot: 0 };
      add(entry, won);
      byServer.set(r.server, entry);
    }
    if (r.rotation !== null) {
      const entry = byRot.get(r.rotation) ?? {
        sideout: { won: 0, tot: 0 },
        break: { won: 0, tot: 0 },
      };
      add(entry[key], won);
      byRot.set(r.rotation, entry);
    }
  }
  result.byRotation = [...byRot.entries()]
    .sort(([a], [b]) => a - b)
    .map(([rotation, v]) => ({ rotation, ...v }));
  result.byServer = [...byServer.entries()].map(([server, v]) => ({ server, ...v }));
  return result;
}

export type PointOrigin = Record<Side, Partial<Record<PointType, number>>>;

/** Conteo de `pointType` de cada lado. */
export function pointOrigin(rallies: readonly Rally[]): PointOrigin {
  const result: PointOrigin = { us: {}, them: {} };
  for (const r of rallies) {
    if (r.winner === null || r.pointType === null) continue;
    const side = result[r.winner];
    side[r.pointType] = (side[r.pointType] ?? 0) + 1;
  }
  return result;
}

export interface SetScore {
  setNumber: number;
  us: number;
  them: number;
  winner: Side | null;
}

export function scoreBySet(state: MatchState): SetScore[] {
  return state.sets.map((s) => ({ setNumber: s.setNumber, ...s.score, winner: s.winner }));
}
