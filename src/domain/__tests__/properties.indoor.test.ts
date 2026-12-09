// @vitest-environment node
import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { ALLOWED_EVALS, SKILLS } from '../constants';
import { replay } from '../replay';
import { isSetOver, setTarget } from '../rules/common';
import type { MatchEvent, Skill } from '../types';
import { FIXTURE_LINEUP, act, buildIndoorMatch, er, pr, setStart } from './helpers';

/** Secuencias aleatorias de acciones, opponentPoint, opponentError y nuevos sets (sin correcciones). */
const actionArb = fc
  .constantFrom(...SKILLS)
  .chain((skill: Skill) =>
    fc.tuple(
      fc.constant(skill),
      fc.constantFrom(...FIXTURE_LINEUP, null),
      fc.constantFrom(...ALLOWED_EVALS[skill]),
    ),
  )
  .map(
    ([skill, playerId, evaluation]) =>
      (): MatchEvent =>
        act(skill, playerId, evaluation),
  );

const eventFactoryArb = fc.oneof(
  { weight: 8, arbitrary: actionArb },
  { weight: 2, arbitrary: fc.constant(() => er()) },
  {
    weight: 2,
    arbitrary: fc
      .constantFrom('attack', 'serve', 'block', 'other' as const)
      .map((how) => () => pr(how)),
  },
  {
    weight: 1,
    arbitrary: fc.constantFrom('us', 'them' as const).map((side) => () => setStart(2, side)),
  },
);

const eventsArb = fc
  .array(eventFactoryArb, { maxLength: 300 })
  .map((factories) => factories.map((make) => make()));

const firstServeArb = fc.constantFrom('us', 'them' as const);

describe('propiedades del motor (piso)', () => {
  it('1. el marcador de cada set = rallies cerrados del set, por ganador', () => {
    fc.assert(
      fc.property(eventsArb, firstServeArb, (events, firstServe) => {
        const s = replay(buildIndoorMatch(events, { firstServe }));
        for (const set of s.sets) {
          const closed = s.rallies.filter(
            (r) => r.setNumber === set.setNumber && r.winner !== null,
          );
          expect(set.score.us).toBe(closed.filter((r) => r.winner === 'us').length);
          expect(set.score.them).toBe(closed.filter((r) => r.winner === 'them').length);
        }
      }),
    );
  });

  it('2. sin marcadores negativos ni puntos después de terminado el set', () => {
    fc.assert(
      fc.property(eventsArb, firstServeArb, (events, firstServe) => {
        const match = buildIndoorMatch(events, { firstServe });
        const s = replay(match);
        for (const set of s.sets) {
          expect(set.score.us).toBeGreaterThanOrEqual(0);
          expect(set.score.them).toBeGreaterThanOrEqual(0);
          const target = setTarget(match, set.setNumber);
          if (set.finished) {
            expect(isSetOver(set.score, target)).toBe(set.winner);
            const loser = Math.min(set.score.us, set.score.them);
            const winner = Math.max(set.score.us, set.score.them);
            // El último punto es el que cerró el set: antes de él no había terminado.
            expect(winner === target ? loser <= target - 2 : winner - loser === 2).toBe(true);
          }
        }
      }),
    );
  });

  it('3. quitar el último evento deja exactamente el estado anterior', () => {
    fc.assert(
      fc.property(eventsArb, firstServeArb, (events, firstServe) => {
        fc.pre(events.length > 0);
        const before = replay(buildIndoorMatch(events.slice(0, -1), { firstServe }));
        const withLast = buildIndoorMatch(events, { firstServe });
        replay(withLast);
        const undone = replay({ ...withLast, events: withLast.events.slice(0, -1) });
        expect(undone).toEqual(before);
      }),
    );
  });

  it('4. el mismo arreglo de eventos da el mismo resultado', () => {
    fc.assert(
      fc.property(eventsArb, firstServeArb, (events, firstServe) => {
        const match = buildIndoorMatch(events, { firstServe });
        expect(replay(structuredClone(match))).toEqual(replay(match));
      }),
    );
  });

  it('5. rotación entre 1 y 6 y lineup con 6 ids distintos', () => {
    fc.assert(
      fc.property(eventsArb, firstServeArb, (events, firstServe) => {
        const s = replay(buildIndoorMatch(events, { firstServe }));
        expect(s.rotation).toBeGreaterThanOrEqual(1);
        expect(s.rotation).toBeLessThanOrEqual(6);
        expect(new Set(s.lineup).size).toBe(6);
        for (const r of s.rallies) {
          expect(r.rotation).toBeGreaterThanOrEqual(1);
          expect(r.rotation).toBeLessThanOrEqual(6);
        }
      }),
    );
  });
});

describe('rendimiento', () => {
  it('replay de 1.000 eventos en menos de 20 ms', () => {
    const events: MatchEvent[] = [];
    const lineup = FIXTURE_LINEUP;
    let i = 0;
    while (events.length < 1000) {
      // Rallies largos sin punto mezclados con puntos de ambos lados; sets nuevos al terminar.
      events.push(act('R', lineup[i % 6] ?? null, '+'), act('E', 'n1', '#'), act('A', 'n4', '+'));
      events.push(
        act('D', 'n6', '+'),
        act('E', 'n1', '+'),
        act('A', 'n3', i % 3 === 0 ? '/' : '#'),
      );
      events.push(i % 2 === 0 ? er() : pr('attack'));
      if (i % 20 === 19) events.push(setStart(2, 'them'));
      i++;
    }
    const match = buildIndoorMatch(events.slice(0, 1000));
    replay(match); // calentamiento
    const times: number[] = [];
    for (let run = 0; run < 5; run++) {
      const start = performance.now();
      replay(match);
      times.push(performance.now() - start);
    }
    times.sort((a, b) => a - b);
    expect(times[2]).toBeLessThan(20);
  });
});
