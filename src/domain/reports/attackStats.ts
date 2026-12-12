import type { EnrichedAction, Evaluation, Zone } from '../types';
import { attackLine, type AttackLine } from './counts';

const attacks = (actions: readonly EnrichedAction[]) =>
  actions.filter((a) => a.event.skill === 'A');

export function attackByPhase(actions: readonly EnrichedAction[]): {
  K1: AttackLine;
  K2: AttackLine;
} {
  const list = attacks(actions);
  return {
    K1: attackLine(list.filter((a) => a.phase === 'K1')),
    K2: attackLine(list.filter((a) => a.phase === 'K2')),
  };
}

export type ReceptionQuality = 'good' | 'regular' | 'bad' | 'none';

/** docs/01 §9: `#` y `+` buena; `!` regular; `-` y `/` mala. */
export function receptionQuality(e: Evaluation | null): ReceptionQuality {
  switch (e) {
    case '#':
    case '+':
      return 'good';
    case '!':
      return 'regular';
    case '-':
    case '/':
      return 'bad';
    default:
      return 'none';
  }
}

/** Ataques K1 según la calidad de la recepción previa. */
export function attackByReception(
  actions: readonly EnrichedAction[],
): Record<ReceptionQuality, AttackLine> {
  const k1 = attacks(actions).filter((a) => a.phase === 'K1');
  const of = (q: ReceptionQuality) =>
    attackLine(k1.filter((a) => receptionQuality(a.receptionEvalBefore) === q));
  return { good: of('good'), regular: of('regular'), bad: of('bad'), none: of('none') };
}

export interface ZoneShare {
  /** `null` = sin zona. */
  zone: Zone | null;
  count: number;
  share: number;
}

/** % de ataques por `startZone`; de mayor a menor, empate por zona y "sin zona" al final. */
export function zoneShares(list: readonly EnrichedAction[]): ZoneShare[] {
  return sharesByZone(list.map((a) => a.event.startZone));
}

/** % por zona (`undefined` = sin zona); de mayor a menor, empate por zona y "sin zona" al final. */
export function sharesByZone(zones: readonly (Zone | undefined)[]): ZoneShare[] {
  const counts = new Map<Zone | null, number>();
  for (const zone of zones) {
    const z = zone ?? null;
    counts.set(z, (counts.get(z) ?? 0) + 1);
  }
  const rank = (z: Zone | null) => (z === null ? 10 : z);
  return [...counts.entries()]
    .map(([zone, count]) => ({ zone, count, share: count / zones.length }))
    .sort((a, b) => b.count - a.count || rank(a.zone) - rank(b.zone));
}

export interface SetterDistribution {
  all: ZoneShare[];
  byPhase: { K1: ZoneShare[]; K2: ZoneShare[] };
  byRotation: { rotation: number; zones: ZoneShare[] }[];
}

/** Distribución del armador (docs/01 §11): por zona de inicio del ataque, por fase y por rotación. */
export function setterDistribution(actions: readonly EnrichedAction[]): SetterDistribution {
  const list = attacks(actions);
  const rotations = [...new Set(list.map((a) => a.rotation).filter((r) => r !== null))].sort(
    (a, b) => a - b,
  );
  return {
    all: zoneShares(list),
    byPhase: {
      K1: zoneShares(list.filter((a) => a.phase === 'K1')),
      K2: zoneShares(list.filter((a) => a.phase === 'K2')),
    },
    byRotation: rotations.map((rotation) => ({
      rotation,
      zones: zoneShares(list.filter((a) => a.rotation === rotation)),
    })),
  };
}
