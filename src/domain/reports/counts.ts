import type { EnrichedAction, Evaluation, Skill } from '../types';
import { ratio } from './format';

export type EvalCounts = Record<Evaluation, number> & { tot: number };

export function countEvals(actions: readonly EnrichedAction[], skill: Skill): EvalCounts {
  const c: EvalCounts = { tot: 0, '#': 0, '+': 0, '!': 0, '-': 0, '/': 0, '=': 0 };
  for (const a of actions) {
    if (a.event.skill !== skill) continue;
    c.tot++;
    c[a.event.evaluation]++;
  }
  return c;
}

export interface AttackLine {
  tot: number;
  err: number;
  blocked: number;
  pts: number;
  kill: number | null;
  eff: number | null;
}

/** Ataque (docs/01 §11): kill % = `#/tot`; eficiencia = `(# − = − /)/tot`. */
export function attackLine(actions: readonly EnrichedAction[]): AttackLine {
  const c = countEvals(actions, 'A');
  return {
    tot: c.tot,
    err: c['='],
    blocked: c['/'],
    pts: c['#'],
    kill: ratio(c['#'], c.tot),
    eff: ratio(c['#'] - c['='] - c['/'], c.tot),
  };
}
