import type { EnrichedAction, Match, MatchState, Skill, Zone } from '../types';
import { sharesByZone, type ZoneShare } from './attackStats';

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
  return buildZoneMap(
    actions
      .filter(
        (a) =>
          a.event.skill === f.skill && (f.playerId === null || a.event.playerId === f.playerId),
      )
      .map((a) => a.event),
  );
}

interface Trajectory {
  startZone?: Zone;
  endZone?: Zone;
}

/** Calor por zona de fin y flechas inicio → fin; sin zona de fin se cuenta aparte. */
function buildZoneMap(list: readonly Trajectory[]): ZoneMap {
  const heat: Record<Zone, number> = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0, 6: 0, 7: 0, 8: 0, 9: 0 };
  const arrows = new Map<string, { from: Zone; to: Zone; count: number }>();
  let withoutZone = 0;
  for (const { startZone, endZone } of list) {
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

export interface RivalAttacks {
  /** Calor en nuestra cancha (`endZone`) y flechas desde la zona rival (`startZone`). */
  map: ZoneMap;
  /** % de esos puntos por la zona rival desde donde atacó. */
  attackers: ZoneShare[];
}

/**
 * Ataques del rival que le dieron punto (docs/01 §12): `opponentPoint(attack)` y `D=`, del set
 * elegido (`null` = todos).
 */
export function rivalAttacks(
  match: Match,
  state: MatchState,
  setNumber: number | null,
): RivalAttacks {
  const byId = new Map(match.events.map((e) => [e.id, e]));
  const list: Trajectory[] = [];
  for (const rally of state.rallies) {
    if (rally.winner !== 'them' || rally.endedBy === null) continue;
    if (setNumber !== null && rally.setNumber !== setNumber) continue;
    const e = byId.get(rally.endedBy);
    if (
      (e?.type === 'opponentPoint' && e.how === 'attack') ||
      (e?.type === 'action' && e.skill === 'D' && e.evaluation === '=')
    ) {
      list.push({
        ...(e.startZone !== undefined && { startZone: e.startZone }),
        ...(e.endZone !== undefined && { endZone: e.endZone }),
      });
    }
  }
  return { map: buildZoneMap(list), attackers: sharesByZone(list.map((t) => t.startZone)) };
}
