import type { Rally } from '../types';

export interface ScorePoint {
  index: number;
  us: number;
  them: number;
}

/** Marcador después de cada rally cerrado de un set (docs/01 §11, "Evolución"). */
export function progression(rallies: readonly Rally[], setNumber: number): ScorePoint[] {
  return rallies.flatMap((r) =>
    r.setNumber === setNumber && r.scoreAfter !== null
      ? [{ index: r.index, us: r.scoreAfter.us, them: r.scoreAfter.them }]
      : [],
  );
}
