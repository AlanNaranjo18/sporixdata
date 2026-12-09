import type { EnrichedAction, Skill, Zone } from '../types';

export interface ZoneMap {
  total: number;
  /** Cantidad por zona de fin (en la cancha rival). */
  heat: Record<Zone, number>;
  maxHeat: number;
  /** Trayectorias con zona de inicio y de fin, ordenadas por inicio y fin. */
  arrows: { from: Zone; to: Zone; count: number }[];
  /** Acciones sin zona de fin. */
  withoutZone: number;
}

/** Mapa de calor y flechas de saque o ataque, opcionalmente de un jugador. */
export function zoneMap(
  actions: readonly EnrichedAction[],
  f: { skill: Extract<Skill, 'S' | 'A'>; playerId: string | null },
): ZoneMap {
  const list = actions.filter(
    (a) => a.event.skill === f.skill && (f.playerId === null || a.event.playerId === f.playerId),
  );
  const heat: Record<Zone, number> = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0, 6: 0, 7: 0, 8: 0, 9: 0 };
  const arrows = new Map<string, { from: Zone; to: Zone; count: number }>();
  let withoutZone = 0;
  for (const a of list) {
    const { startZone, endZone } = a.event;
    if (endZone === undefined) {
      withoutZone++;
      continue;
    }
    heat[endZone]++;
    if (startZone !== undefined) {
      const key = `${startZone}-${endZone}`;
      const arrow = arrows.get(key) ?? { from: startZone, to: endZone, count: 0 };
      arrow.count++;
      arrows.set(key, arrow);
    }
  }
  return {
    total: list.length,
    heat,
    maxHeat: Math.max(...Object.values(heat)),
    arrows: [...arrows.values()].sort((a, b) => a.from - b.from || a.to - b.to),
    withoutZone,
  };
}
