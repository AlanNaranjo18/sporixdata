// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { replay } from '../replay';
import type { MatchEvent } from '../types';
import {
  act,
  buildIndoorMatch,
  codes,
  er,
  liberoIn,
  pr,
  scoreCorrection,
  setStart,
  sub,
} from './helpers';

const score = (us: number, them: number) => ({ us, them });

describe('estado inicial', () => {
  it("con firstServe 'us': 0–0, sacamos, sacador n1, rotación 1", () => {
    const s = replay(buildIndoorMatch([]));
    expect(s.currentSet?.score).toEqual(score(0, 0));
    expect(s.servingSide).toBe('us');
    expect(s.server).toBe('n1');
    expect(s.rotation).toBe(1);
    expect(s.diagnostics).toEqual([]);
  });
});

describe('E1 — Ace', () => {
  it('1–0, sacamos, sacador n1, rotación 1; rally 1 ace', () => {
    const s = replay(buildIndoorMatch([act('S', 'n1', '#')]));
    expect(s.currentSet?.score).toEqual(score(1, 0));
    expect(s.servingSide).toBe('us');
    expect(s.server).toBe('n1');
    expect(s.rotation).toBe(1);
    expect(s.rallies[0]).toMatchObject({ index: 1, winner: 'us', pointType: 'ace' });
  });
});

describe('E2 — Sideout con rotación', () => {
  const events = [act('R', 'n2', '-'), act('E', 'n1', '-'), act('A', 'n4', '#')];

  it('antes del primer evento saca el rival y server es null', () => {
    const s = replay(buildIndoorMatch([], { firstServe: 'them' }));
    expect(s.servingSide).toBe('them');
    expect(s.server).toBeNull();
  });

  it('1–0, sacamos, lineup rotado, sacador n2, rotación 6', () => {
    const s = replay(buildIndoorMatch(events, { firstServe: 'them' }));
    expect(s.currentSet?.score).toEqual(score(1, 0));
    expect(s.servingSide).toBe('us');
    expect(s.lineup).toEqual(['n2', 'n3', 'n4', 'n5', 'n6', 'n1']);
    expect(s.server).toBe('n2');
    expect(s.rotation).toBe(6);
  });

  it('A n4: K1 con recepción -, rally 1 attack con rotación 1', () => {
    const s = replay(buildIndoorMatch(events, { firstServe: 'them' }));
    const attack = s.actions[2];
    expect(attack).toMatchObject({ phase: 'K1', receptionEvalBefore: '-', pointTo: 'us' });
    expect(s.rallies[0]).toMatchObject({ pointType: 'attack', rotation: 1, servingSide: 'them' });
  });
});

describe('E3 — Error propio y error del rival', () => {
  it('tras S n1 =: 0–1, saca el rival, lineup sin cambios', () => {
    const s = replay(buildIndoorMatch([act('S', 'n1', '=')]));
    expect(s.currentSet?.score).toEqual(score(0, 1));
    expect(s.servingSide).toBe('them');
    expect(s.lineup).toEqual(['n1', 'n2', 'n3', 'n4', 'n5', 'n6']);
    expect(s.rallies[0]).toMatchObject({ winner: 'them', pointType: 'ourError' });
  });

  it('tras ER: 1–1, sacamos, rotamos, sacador n2, rotación 6', () => {
    const s = replay(buildIndoorMatch([act('S', 'n1', '='), er()]));
    expect(s.currentSet?.score).toEqual(score(1, 1));
    expect(s.servingSide).toBe('us');
    expect(s.lineup).toEqual(['n2', 'n3', 'n4', 'n5', 'n6', 'n1']);
    expect(s.server).toBe('n2');
    expect(s.rotation).toBe(6);
    expect(s.rallies[1]).toMatchObject({ index: 2, pointType: 'opponentError' });
  });
});

describe('E4 — Nos bloquean', () => {
  it('0–1, saca el rival, rally 1 block, A n4 K2', () => {
    const s = replay(
      buildIndoorMatch([
        act('S', 'n1', '-'),
        act('D', 'n5', '+'),
        act('E', 'n1', '#'),
        act('A', 'n4', '/'),
      ]),
    );
    expect(s.currentSet?.score).toEqual(score(0, 1));
    expect(s.servingSide).toBe('them');
    expect(s.rallies[0]).toMatchObject({ winner: 'them', pointType: 'block' });
    expect(s.actions[3]).toMatchObject({ phase: 'K2', pointTo: 'them' });
    // "Errores de n4: 1" es un indicador de reporte (Fase 4); aquí: su acción dio el punto al rival.
    expect(s.actions.filter((a) => a.event.playerId === 'n4' && a.pointTo === 'them')).toHaveLength(
      1,
    );
  });
});

describe('E5 — K1 y K2 en el mismo rally', () => {
  it('1–0, sacamos, rotación 6; A n2 K1 rec #, A n3 K2 rec null', () => {
    const s = replay(
      buildIndoorMatch(
        [
          act('R', 'n5', '#'),
          act('E', 'n1', '#'),
          act('A', 'n2', '-'),
          act('D', 'n6', '+'),
          act('E', 'n1', '+'),
          act('A', 'n3', '#'),
        ],
        { firstServe: 'them' },
      ),
    );
    expect(s.currentSet?.score).toEqual(score(1, 0));
    expect(s.servingSide).toBe('us');
    expect(s.rotation).toBe(6);
    expect(s.actions[2]).toMatchObject({ phase: 'K1', receptionEvalBefore: '#' });
    expect(s.actions[5]).toMatchObject({ phase: 'K2', receptionEvalBefore: null });
  });
});

describe('E6 — Puntos del rival', () => {
  const events = [
    pr('attack'),
    pr('serve'),
    act('R', 'n2', '='),
    er(),
    act('S', 'n2', '+'),
    act('D', 'n6', '='),
  ];

  it('marcadores tras cada punto y estado final', () => {
    const s = replay(buildIndoorMatch(events));
    expect(s.rallies.map((r) => r.scoreAfter)).toEqual([
      score(0, 1),
      score(0, 2),
      score(0, 3),
      score(1, 3),
      score(1, 4),
    ]);
    expect(s.servingSide).toBe('them');
    expect(s.server).toBeNull();
    expect(s.rotation).toBe(6);
    expect(s.lineup).toEqual(['n2', 'n3', 'n4', 'n5', 'n6', 'n1']);
  });

  it('sideout en el 1–3: lineup rotado y sacador n2', () => {
    const s = replay(buildIndoorMatch(events.slice(0, 4)));
    expect(s.lineup).toEqual(['n2', 'n3', 'n4', 'n5', 'n6', 'n1']);
    expect(s.server).toBe('n2');
  });

  it('tipos de punto del rival y su origen', () => {
    const s = replay(buildIndoorMatch(events));
    const theirs = s.rallies.filter((r) => r.winner === 'them').map((r) => r.pointType);
    expect(theirs).toEqual(['attack', 'serve', 'serve', 'attack']);
    expect(theirs.filter((t) => t === 'attack')).toHaveLength(2);
    expect(theirs.filter((t) => t === 'serve')).toHaveLength(2);
  });
});

describe('E7 — Fin de set y de partido', () => {
  it('E7a: 25–23 cierra el set; otra acción da SET_NOT_STARTED y se ignora', () => {
    const extra = act('S', 'n1', '#');
    const s = replay(buildIndoorMatch([scoreCorrection(24, 23), act('S', 'n1', '#'), extra]));
    expect(s.sets[0]).toMatchObject({ score: score(25, 23), finished: true, winner: 'us' });
    expect(s.currentSet).toBeNull();
    expect(s.setsWon).toEqual(score(1, 0));
    expect(s.diagnostics).toEqual([
      expect.objectContaining({ eventId: extra.id, severity: 'error', code: 'SET_NOT_STARTED' }),
    ]);
    expect(s.actions).toHaveLength(1);
  });

  it('E7b: 25–24 sigue; 26–24 termina', () => {
    const s1 = replay(buildIndoorMatch([scoreCorrection(24, 24), act('S', 'n1', '#')]));
    expect(s1.currentSet).toMatchObject({ score: score(25, 24), finished: false });
    const s2 = replay(
      buildIndoorMatch([scoreCorrection(24, 24), act('S', 'n1', '#'), act('S', 'n1', '#')]),
    );
    expect(s2.sets[0]).toMatchObject({ score: score(26, 24), finished: true, winner: 'us' });
  });

  it('E7c: con setPoints 21, 21–19 termina el set', () => {
    const s = replay(buildIndoorMatch([scoreCorrection(20, 19), er()], { setPoints: 21 }));
    expect(s.sets[0]).toMatchObject({ score: score(21, 19), finished: true, winner: 'us' });
  });

  it('E7d: partido a 5 sets, el 5.º a 15; luego setStart da MATCH_FINISHED', () => {
    const ours = (n: number): MatchEvent[] => [setStart(n, 'us'), scoreCorrection(24, 0), er()];
    const theirs = (n: number): MatchEvent[] => [
      setStart(n, 'us'),
      scoreCorrection(0, 24),
      pr('other'),
    ];
    const extra = setStart(6, 'us');
    const s = replay(
      buildIndoorMatch(
        [
          ...ours(1),
          ...theirs(2),
          ...ours(3),
          ...theirs(4),
          setStart(5, 'us'),
          scoreCorrection(14, 13),
          er(),
          extra,
        ],
        { firstServe: null },
      ),
    );
    expect(s.sets.map((x) => [x.score, x.winner])).toEqual([
      [score(25, 0), 'us'],
      [score(0, 25), 'them'],
      [score(25, 0), 'us'],
      [score(0, 25), 'them'],
      [score(15, 13), 'us'],
    ]);
    expect(s.finished).toBe(true);
    expect(s.winner).toBe('us');
    expect(s.setsWon).toEqual(score(3, 2));
    expect(s.diagnostics).toEqual([
      expect.objectContaining({ eventId: extra.id, severity: 'error', code: 'MATCH_FINISHED' }),
    ]);
  });
});

describe('E8 — Líbero', () => {
  it('E8a: entra por n6, sale solo al llegar a P4', () => {
    const events = [liberoIn('n10', 'n6'), er(), pr('other'), er()];
    const afterFirst = replay(buildIndoorMatch(events.slice(0, 2), { firstServe: 'them' }));
    expect(afterFirst.lineup).toEqual(['n2', 'n3', 'n4', 'n5', 'n10', 'n1']);

    const s = replay(buildIndoorMatch(events, { firstServe: 'them' }));
    expect(s.lineup).toEqual(['n3', 'n4', 'n5', 'n6', 'n1', 'n2']);
    expect(s.liberoOnCourt).toBeNull();
    expect(s.diagnostics).toEqual([
      expect.objectContaining({
        eventId: events[3]?.id,
        severity: 'info',
        code: 'LIBERO_AUTO_OUT',
      }),
    ]);
    expect(s.currentSet?.score).toEqual(score(2, 1));
    expect(s.servingSide).toBe('us');
    expect(s.server).toBe('n3');
    expect(s.rotation).toBe(5);
  });

  it('E8b: líbero por n1 al saque: LIBERO_SERVING y SETTER_NOT_ON_COURT una vez; rotación 1', () => {
    const s = replay(buildIndoorMatch([liberoIn('n10', 'n1')]));
    expect(s.server).toBe('n10');
    expect(s.rotation).toBe(1);
    expect(codes(s.diagnostics).sort()).toEqual(['LIBERO_SERVING', 'SETTER_NOT_ON_COURT']);
    expect(s.diagnostics.every((d) => d.severity === 'warning')).toBe(true);
  });
});

describe('E9 — Cambios', () => {
  it('n1 → n7: armador rastreado n7, rotación 1, subsUsed 1', () => {
    const s = replay(buildIndoorMatch([sub('n1', 'n7')]));
    expect(s.lineup).toEqual(['n7', 'n2', 'n3', 'n4', 'n5', 'n6']);
    expect(s.setterId).toBe('n7');
    expect(s.rotation).toBe(1);
    expect(s.currentSet?.subsUsed).toBe(1);
    expect(s.diagnostics).toEqual([]);
  });

  it('el 7.º cambio da SUB_LIMIT_EXCEEDED y se aplica igual', () => {
    const subs = [
      sub('n1', 'n7'),
      sub('n7', 'n1'),
      sub('n1', 'n7'),
      sub('n7', 'n1'),
      sub('n1', 'n7'),
      sub('n7', 'n1'),
      sub('n1', 'n7'),
    ];
    const s = replay(buildIndoorMatch(subs));
    expect(s.currentSet?.subsUsed).toBe(7);
    expect(s.lineup?.[0]).toBe('n7');
    expect(s.diagnostics).toEqual([
      expect.objectContaining({
        eventId: subs[6]?.id,
        severity: 'warning',
        code: 'SUB_LIMIT_EXCEEDED',
      }),
    ]);
  });

  it('n9 → n1 (n9 no está en cancha): PLAYER_NOT_ON_COURT, ignorado', () => {
    const bad = sub('n9', 'n1');
    const s = replay(buildIndoorMatch([bad]));
    expect(s.lineup).toEqual(['n1', 'n2', 'n3', 'n4', 'n5', 'n6']);
    expect(s.currentSet?.subsUsed).toBe(0);
    expect(s.diagnostics).toEqual([
      expect.objectContaining({ eventId: bad.id, severity: 'error', code: 'PLAYER_NOT_ON_COURT' }),
    ]);
  });
});
