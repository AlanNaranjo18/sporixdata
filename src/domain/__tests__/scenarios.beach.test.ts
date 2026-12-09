// @vitest-environment node
import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { ALLOWED_EVALS, SKILLS } from '../constants';
import { parseCode } from '../codeParser';
import { replay } from '../replay';
import { sideoutBreak } from '../reports/teamStats';
import { suggestNext } from '../suggestions';
import type { MatchEvent, Skill } from '../types';
import {
  act,
  beachSetStart,
  buildBeachMatch,
  codes,
  er,
  liberoIn,
  liberoOut,
  lineupCorrection,
  pr,
  scoreCorrection,
  setterChange,
  sub,
  timeout,
} from './helpers';

const infoCodes = (s: ReturnType<typeof replay>, eventId: string) =>
  s.diagnostics.filter((d) => d.eventId === eventId).map((d) => d.code);

describe('E13 — Saque alterno', () => {
  const events = [
    act('S', 'n2', '#'),
    act('S', 'n2', '='),
    act('R', 'n5', '#'),
    act('E', 'n2', '+'),
    act('A', 'n5', '#'),
    act('S', 'n5', '='),
    er(),
  ];
  const s = replay(buildBeachMatch(events));

  it('marcadores y sacadores', () => {
    expect(s.rallies.map((r) => `${r.scoreAfter?.us}–${r.scoreAfter?.them}`)).toEqual([
      '1–0',
      '1–1',
      '2–1',
      '2–2',
      '3–2',
    ]);
    expect(s.rallies.filter((r) => r.servingSide === 'us').map((r) => r.server)).toEqual([
      'n2',
      'n2',
      'n5',
    ]);
    expect(s.servingSide).toBe('us');
    expect(s.server).toBe('n2');
    expect(s.nextServerIndex).toBe(1);
    expect(s.servingOrder).toEqual(['n2', 'n5']);
    expect(s.rotation).toBeNull();
    expect(s.lineup).toBeNull();
    expect(s.actions.every((a) => a.rotation === null)).toBe(true);
    expect(s.diagnostics.filter((d) => d.severity !== 'info')).toEqual([]);
  });

  it('fase del ataque, break por sacador y sideout', () => {
    const attack = s.actions.find((a) => a.event.skill === 'A');
    expect(attack?.phase).toBe('K1');
    expect(attack?.receptionEvalBefore).toBe('#');
    const sb = sideoutBreak(s.rallies.filter((r) => r.winner !== null));
    expect(sb.byServer).toEqual([
      { server: 'n2', won: 1, tot: 2 },
      { server: 'n5', won: 0, tot: 1 },
    ]);
    expect(sb.sideout).toEqual({ won: 2, tot: 2 });
    expect(sb.byRotation).toEqual([]);
  });
});

describe('E14 — Empieza sacando el rival', () => {
  it('el primer sacador es el primero del orden', () => {
    const match = buildBeachMatch([er(), pr('other'), er()], { firstServe: 'them' });
    const s = replay(match);
    const r = s.rallies;
    expect([r[0]?.scoreAfter, s.rallies[1]?.server]).toEqual([{ us: 1, them: 0 }, 'n2']);
    expect(r[1]?.scoreAfter).toEqual({ us: 1, them: 1 });
    expect(r[2]?.scoreAfter).toEqual({ us: 2, them: 1 });
    expect(s.server).toBe('n5');
    expect(s.nextServerIndex).toBe(0);
  });
  it('antes del primer punto no hay sacador nuestro', () => {
    const s = replay(buildBeachMatch([], { firstServe: 'them' }));
    expect([s.server, s.nextServerIndex, s.servingSide]).toEqual([null, 0, 'them']);
  });
});

describe('E15 — Avisos y formato de playa', () => {
  it('cambios de cancha, tiempo técnico, sets a 21 y set 3 a 15', () => {
    const p1 = er();
    const p2 = er();
    const p3 = er();
    const p4 = pr('other');
    const p5 = er();
    const p6 = er();
    const p7 = er();
    const c1 = scoreCorrection(3, 3);
    const events: MatchEvent[] = [
      c1,
      p1,
      scoreCorrection(10, 10),
      p2,
      scoreCorrection(20, 18),
      p3,
      beachSetStart(2, 'us'),
      scoreCorrection(18, 20),
      p4,
      beachSetStart(3, 'them'),
      scoreCorrection(2, 2),
      p5,
      scoreCorrection(10, 10),
      p6,
      scoreCorrection(14, 13),
      p7,
    ];
    const s = replay(buildBeachMatch(events));
    expect(infoCodes(s, c1.id)).toEqual([]);
    expect(infoCodes(s, p1.id)).toEqual(['SWITCH_SIDES']);
    expect(infoCodes(s, p2.id)).toEqual(['TECHNICAL_TIMEOUT', 'SWITCH_SIDES']);
    expect(s.sets[0]).toMatchObject({ score: { us: 21, them: 18 }, winner: 'us', finished: true });
    expect(s.sets[1]).toMatchObject({ score: { us: 18, them: 21 }, winner: 'them' });
    expect(infoCodes(s, p5.id)).toEqual(['SWITCH_SIDES']);
    expect(infoCodes(s, p6.id)).toEqual([]);
    expect(s.sets[2]).toMatchObject({ score: { us: 15, them: 13 }, winner: 'us' });
    expect(s.finished).toBe(true);
    expect(s.setsWon).toEqual({ us: 2, them: 1 });
    expect(s.diagnostics.every((d) => d.severity === 'info')).toBe(true);
    expect(s.diagnostics.find((d) => d.code === 'SWITCH_SIDES')?.message).toBe('Cambio de cancha.');
  });

  it('el punto que cierra el set no avisa cambio de cancha', () => {
    const last = er();
    const s = replay(buildBeachMatch([scoreCorrection(20, 14), last]));
    expect(s.sets[0]?.finished).toBe(true);
    expect(infoCodes(s, last.id)).toEqual([]);
  });

  it('un tiempo por set; el segundo avisa', () => {
    const second = timeout('us');
    const s = replay(buildBeachMatch([timeout('us'), second]));
    expect(codes(s.diagnostics)).toEqual(['TIMEOUT_LIMIT_EXCEEDED']);
    expect(s.diagnostics[0]?.eventId).toBe(second.id);
  });
});

describe('E16 — Eventos no válidos en playa', () => {
  it('cambios, líbero y armador se ignoran con error', () => {
    const events = [sub('n2', 'n4'), liberoIn('n10', 'n2'), liberoOut('n10'), setterChange('n2')];
    const s = replay(buildBeachMatch(events));
    expect(codes(s.diagnostics)).toEqual([
      'INVALID_FOR_BEACH',
      'INVALID_FOR_BEACH',
      'INVALID_FOR_BEACH',
      'INVALID_FOR_BEACH',
    ]);
    expect(s.diagnostics.every((d) => d.severity === 'error')).toBe(true);
    expect(s.currentSet?.subsUsed).toBe(0);
    expect(s.server).toBe('n2');
  });

  it('saque de alguien fuera de la pareja: WRONG_SERVER y el punto cuenta', () => {
    const s = replay(buildBeachMatch([act('S', 'n4', '#')]));
    expect(codes(s.diagnostics)).toEqual(['WRONG_SERVER']);
    expect(s.diagnostics[0]?.severity).toBe('warning');
    expect(s.currentSet?.score).toEqual({ us: 1, them: 0 });
  });
});

describe('Playa: inicio de set y correcciones', () => {
  it('orden de saque inválido → error INVALID_SERVING_ORDER, el set no empieza', () => {
    const bad: MatchEvent = { ...beachSetStart(1, 'us', ['n2', 'n2']) };
    const missing: MatchEvent = {
      id: 'x',
      ts: 't',
      type: 'setStart',
      setNumber: 1,
      firstServe: 'us',
    };
    const s = replay(buildBeachMatch([bad, missing], { firstServe: null }));
    expect(codes(s.diagnostics)).toEqual(['INVALID_SERVING_ORDER', 'INVALID_SERVING_ORDER']);
    expect(s.sets).toEqual([]);
  });

  it('corregir el orden y el lado al saque', () => {
    const s1 = replay(
      buildBeachMatch([
        pr('other'),
        lineupCorrection({ servingSide: 'us', servingOrder: ['n5', 'n2'] }),
      ]),
    );
    expect([s1.servingSide, s1.server, s1.servingOrder]).toEqual(['us', 'n2', ['n5', 'n2']]);
    expect(s1.nextServerIndex).toBe(0);

    const s2 = replay(buildBeachMatch([lineupCorrection({ servingSide: 'them' })]));
    expect([s2.servingSide, s2.server]).toEqual(['them', null]);

    const s3 = replay(buildBeachMatch([lineupCorrection({ servingOrder: ['n5', 'n2'] })]));
    expect(s3.server).toBe('n2');

    const s4 = replay(
      buildBeachMatch([lineupCorrection({ lineup: ['n1', 'n2', 'n3', 'n4', 'n5', 'n6'] })]),
    );
    expect(codes(s4.diagnostics)).toEqual(['INVALID_FOR_BEACH']);

    const s5 = replay(buildBeachMatch([lineupCorrection({ servingOrder: ['n5', 'n5'] })]));
    expect(codes(s5.diagnostics)).toEqual(['INVALID_SERVING_ORDER']);
  });
});

describe('Playa: sugerencias y código rápido', () => {
  it('sacador al empezar; compañero de quien recibió o defendió para el armado', () => {
    const match = buildBeachMatch([]);
    expect(suggestNext(replay(match), match)).toEqual({ skill: 'S', playerId: 'n2' });
    const afterReception = buildBeachMatch([act('S', 'n2', '='), act('R', 'n2', '+')]);
    expect(suggestNext(replay(afterReception), afterReception)).toEqual({
      skill: 'E',
      playerId: 'n5',
    });
    const afterDefense = buildBeachMatch([act('S', 'n2', '+'), act('D', 'n5', '!')]);
    expect(suggestNext(replay(afterDefense), afterDefense)).toEqual({ skill: 'E', playerId: 'n2' });
    const unknown = buildBeachMatch([act('S', 'n2', '+'), act('D', null, '!')]);
    expect(suggestNext(replay(unknown), unknown)).toEqual({ skill: 'E', playerId: null });
  });

  it('número fuera de la pareja', () => {
    const r = parseCode('4A#', buildBeachMatch([]));
    expect(r).toEqual({ ok: false, error: 'El número 4 no está en la pareja' });
  });
});

/** docs/02 §3, propiedad 5 (playa). */
describe('propiedades del motor (playa)', () => {
  const actionArb = fc
    .constantFrom(...SKILLS)
    .chain((skill: Skill) =>
      fc.tuple(
        fc.constant(skill),
        fc.constantFrom('n2', 'n5', null),
        fc.constantFrom(...ALLOWED_EVALS[skill]),
      ),
    )
    .map(
      ([skill, p, e]) =>
        (): MatchEvent =>
          act(skill, p, e),
    );
  const eventsArb = fc
    .array(
      fc.oneof(
        { weight: 8, arbitrary: actionArb },
        { weight: 2, arbitrary: fc.constant(() => er()) },
        { weight: 2, arbitrary: fc.constant(() => pr('other')) },
        {
          weight: 1,
          arbitrary: fc
            .constantFrom('us', 'them' as const)
            .map((side) => () => beachSetStart(2, side)),
        },
      ),
      { maxLength: 300 },
    )
    .map((fs) => fs.map((make) => make()));

  it('el sacador es uno de los dos y nunca saca el mismo dos turnos seguidos', () => {
    fc.assert(
      fc.property(eventsArb, fc.constantFrom('us', 'them' as const), (events, firstServe) => {
        const s = replay(buildBeachMatch(events, { firstServe }));
        for (const set of s.sets) {
          const turns: (string | null)[] = [];
          let previousUs = false;
          for (const r of s.rallies.filter((x) => x.setNumber === set.setNumber)) {
            if (r.servingSide === 'us') {
              expect(['n2', 'n5']).toContain(r.server);
              if (previousUs) expect(r.server).toBe(turns[turns.length - 1]);
              else turns.push(r.server);
            }
            previousUs = r.servingSide === 'us';
          }
          for (let i = 1; i < turns.length; i++) expect(turns[i]).not.toBe(turns[i - 1]);
        }
        expect(s.rotation).toBeNull();
      }),
    );
  });

  it('marcador = rallies cerrados; mismo arreglo, mismo resultado', () => {
    fc.assert(
      fc.property(eventsArb, (events) => {
        const match = buildBeachMatch(events);
        const s = replay(match);
        for (const set of s.sets) {
          const closed = s.rallies.filter(
            (r) => r.setNumber === set.setNumber && r.winner !== null,
          );
          expect(set.score.us).toBe(closed.filter((r) => r.winner === 'us').length);
        }
        expect(replay(structuredClone(match))).toEqual(s);
      }),
    );
  });
});
