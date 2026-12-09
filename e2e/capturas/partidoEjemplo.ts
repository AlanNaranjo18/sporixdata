/**
 * Partido de ejemplo con datos ficticios para las capturas del README (piso, rival "Club Ejemplo").
 * Usa el motor real (`replay`) para saber en cada rally quién saca, quién está en la cancha y si el set
 * terminó. Es determinista: siempre genera el mismo partido.
 */
import { replay } from '../../src/domain/replay';
import type {
  Evaluation,
  Lineup,
  Match,
  MatchEvent,
  Player,
  Side,
  Skill,
  Zone,
} from '../../src/domain/types';

export const PLAYERS: Player[] = [
  { id: 'p1', number: 1, name: 'Valentina Ríos', role: 'S' },
  { id: 'p4', number: 4, name: 'Camila Torres', role: 'OH' },
  { id: 'p7', number: 7, name: 'Sofía Herrera', role: 'MB' },
  { id: 'p9', number: 9, name: 'Daniela Pérez', role: 'OPP' },
  { id: 'p11', number: 11, name: 'Mariana López', role: 'OH' },
  { id: 'p14', number: 14, name: 'Lucía Gómez', role: 'MB' },
  { id: 'p12', number: 12, name: 'Isabel Moreno', role: 'L' },
];
const LINEUP: Lineup = ['p1', 'p4', 'p7', 'p9', 'p11', 'p14'];
const DATE = '2026-12-05';

/** Generador pseudoaleatorio con semilla (mulberry32): mismo partido en cada ejecución. */
function random(seed: number): () => number {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

type Weighted<T> = [T, number][];

export interface ExampleOptions {
  /** Corta el partido al llegar a este set: sin iniciarlo (`'start'`) o con algunos rallies (`'live'`). */
  stopAt?: { setNumber: number; mode: 'start' | 'live' };
}

export function exampleMatch(options: ExampleOptions = {}): Match {
  const rnd = random(20261205);
  const pick = <T>(items: Weighted<T>): T => {
    const total = items.reduce((s, [, w]) => s + w, 0);
    let r = rnd() * total;
    for (const [item, w] of items) {
      r -= w;
      if (r <= 0) return item;
    }
    const last = items[items.length - 1];
    if (!last) throw new Error('lista vacía');
    return last[0];
  };
  const events: MatchEvent[] = [];
  let seq = 0;
  const base = Date.parse(`${DATE}T19:00:00.000Z`);
  const push = <T extends DistributiveOmit<MatchEvent, 'id' | 'ts'>>(e: T) => {
    seq++;
    const event: MatchEvent = {
      ...e,
      id: `ej${seq}`,
      ts: new Date(base + seq * 9000).toISOString(),
    };
    events.push(event);
  };
  const match = (): Match => ({
    id: 'partido-ejemplo',
    schemaVersion: 1,
    modality: 'indoor',
    date: DATE,
    teamName: 'Halcones',
    opponentName: 'Club Ejemplo',
    competition: 'Liga de ejemplo · Fecha 3',
    setPoints: 25,
    players: PLAYERS.map((p) => ({ ...p })),
    events: [...events],
    createdAt: `${DATE}T19:00:00.000Z`,
    updatedAt: `${DATE}T21:00:00.000Z`,
  });
  const action = (
    playerId: string | null,
    skill: Skill,
    evaluation: Evaluation,
    zones: Partial<{ startZone: Zone; endZone: Zone }> = {},
  ) => push({ type: 'action', playerId, skill, evaluation, ...zones });

  /** Zona de destino en la cancha rival: más a los fondos (1, 6, 5) que a la red. */
  const target = (): Zone =>
    pick<Zone>([
      [1, 5],
      [6, 4],
      [5, 5],
      [7, 2],
      [8, 2],
      [9, 2],
      [2, 1],
      [3, 1],
      [4, 1],
    ]);

  /** Nuestro ataque: punta por 4, central por 3, opuesto por 2. Devuelve quién ganó el rally o null. */
  const attack = (lineup: readonly string[], setterId: string | null): Side | null => {
    const front = [lineup[1], lineup[2], lineup[3]].filter(
      (id): id is string => id !== undefined && id !== setterId,
    );
    const zoneOf = (id: string): Zone => {
      const role = PLAYERS.find((p) => p.id === id)?.role;
      return role === 'MB' ? 3 : role === 'OPP' ? 2 : 4;
    };
    const attacker = pick(front.map((id): [string, number] => [id, zoneOf(id) === 3 ? 2 : 4]));
    if (setterId)
      action(
        setterId,
        'E',
        pick<Evaluation>([
          ['#', 5],
          ['+', 3],
          ['!', 1],
        ]),
      );
    const evaluation = pick<Evaluation>([
      ['#', 44],
      ['+', 14],
      ['!', 10],
      ['-', 8],
      ['/', 8],
      ['=', 10],
    ]);
    action(attacker, 'A', evaluation, { startZone: zoneOf(attacker), endZone: target() });
    if (evaluation === '#') return 'us';
    if (evaluation === '=' || evaluation === '/') return 'them';
    return null;
  };

  /** El rival tiene el balón: ataca y gana, se equivoca, o defendemos y contraatacamos. */
  const rivalBall = (lineup: readonly string[], setterId: string | null): void => {
    for (let k = 0; k < 4; k++) {
      const r = rnd();
      if (r < 0.3) {
        push({
          type: 'opponentPoint',
          how: pick([
            ['attack', 6],
            ['block', 2],
            ['other', 1],
          ]),
        });
        return;
      }
      if (r < 0.48) {
        push({ type: 'opponentError' });
        return;
      }
      const back = [lineup[0], lineup[4], lineup[5]].filter((id): id is string => id !== undefined);
      const digger = pick(back.map((id): [string, number] => [id, 1]));
      const dig = pick<Evaluation>([
        ['+', 4],
        ['!', 3],
        ['-', 2],
        ['#', 1],
      ]);
      action(digger, 'D', dig);
      const won = attack(lineup, setterId);
      if (won !== null) return;
    }
    push({ type: 'opponentError' });
  };

  const sets = 5;
  for (let setNumber = 1; setNumber <= sets; setNumber++) {
    if (replay(match()).finished) break;
    if (options.stopAt?.setNumber === setNumber && options.stopAt.mode === 'start') break;
    push({
      type: 'setStart',
      setNumber,
      firstServe: setNumber % 2 === 1 ? 'us' : 'them',
      lineup: LINEUP,
      setterId: 'p1',
      liberoIds: ['p12'],
    });
    let rallies = 0;
    for (;;) {
      const state = replay(match());
      if (state.currentSet === null || state.currentSet.finished) break;
      if (
        options.stopAt?.setNumber === setNumber &&
        options.stopAt.mode === 'live' &&
        rallies >= 24
      ) {
        return match();
      }
      rallies++;
      const lineup = state.lineup ?? LINEUP;
      const setterId = state.setterId;
      if (state.servingSide === 'us') {
        const serve = pick<Evaluation>([
          ['#', 7],
          ['+', 18],
          ['!', 30],
          ['-', 25],
          ['/', 6],
          ['=', 14],
        ]);
        action(state.server, 'S', serve, { startZone: 1, endZone: target() });
        if (serve === '#' || serve === '=') continue;
        if (serve === '/') {
          if (attack(lineup, setterId) === null) rivalBall(lineup, setterId);
          continue;
        }
        rivalBall(lineup, setterId);
      } else {
        const receivers = [
          'p12',
          ...lineup.filter((id) => PLAYERS.find((p) => p.id === id)?.role === 'OH'),
        ];
        const receiver = pick(receivers.map((id): [string, number] => [id, id === 'p12' ? 3 : 2]));
        const reception = pick<Evaluation>([
          ['#', 22],
          ['+', 26],
          ['!', 24],
          ['-', 14],
          ['/', 6],
          ['=', 8],
        ]);
        action(receiver, 'R', reception);
        if (reception === '=') continue;
        if (reception === '/') {
          rivalBall(lineup, setterId);
          continue;
        }
        if (attack(lineup, setterId) === null) rivalBall(lineup, setterId);
      }
    }
  }
  return match();
}

type DistributiveOmit<T, K extends PropertyKey> = T extends unknown ? Omit<T, K> : never;
