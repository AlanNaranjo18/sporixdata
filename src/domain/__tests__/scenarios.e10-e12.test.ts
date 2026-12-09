// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { replay } from '../replay';
import type { MatchEvent } from '../types';
import { act, buildIndoorMatch, codes } from './helpers';
import { e10Events, e10Rallies } from './fixtures';

const score = (us: number, them: number) => ({ us, them });

describe('E10 — Set de referencia', () => {
  const groups = e10Rallies();
  const s = replay(buildIndoorMatch(groups.flat()));

  it('estado final 4–4, saca el rival, lineup y rotación 5, sin diagnósticos', () => {
    expect(s.currentSet?.score).toEqual(score(4, 4));
    expect(s.servingSide).toBe('them');
    expect(s.server).toBeNull();
    expect(s.lineup).toEqual(['n3', 'n4', 'n5', 'n6', 'n1', 'n2']);
    expect(s.rotation).toBe(5);
    expect(s.diagnostics).toEqual([]);
  });

  it('evolución del marcador', () => {
    expect(s.rallies.map((r) => r.scoreAfter)).toEqual([
      score(1, 0),
      score(1, 1),
      score(2, 1),
      score(3, 1),
      score(3, 2),
      score(3, 3),
      score(4, 3),
      score(4, 4),
    ]);
  });

  it('tabla de rallies: saca, rotación al inicio, gana y tipo', () => {
    expect(
      s.rallies.map((r) => [r.index, r.servingSide, r.rotation, r.winner, r.pointType]),
    ).toEqual([
      [1, 'us', 1, 'us', 'attack'],
      [2, 'us', 1, 'them', 'ourError'],
      [3, 'them', 1, 'us', 'attack'],
      [4, 'us', 6, 'us', 'block'],
      [5, 'us', 6, 'them', 'ourError'],
      [6, 'them', 6, 'them', 'block'],
      [7, 'them', 6, 'us', 'attack'],
      [8, 'us', 5, 'them', 'attack'],
    ]);
  });

  it('cada rally tiene sus acciones y el evento que dio el punto', () => {
    s.rallies.forEach((rally, i) => {
      const group = groups[i] ?? [];
      const actionIds = group.filter((e) => e.type === 'action').map((e) => e.id);
      expect(rally.actionIds).toEqual(actionIds);
      expect(rally.endedBy).toBe(group[group.length - 1]?.id);
    });
  });

  it('fases y recepción previa de cada ataque', () => {
    const attacks = s.actions
      .filter((a) => a.event.skill === 'A')
      .map((a) => [a.event.playerId, a.rallyIndex, a.phase, a.receptionEvalBefore]);
    expect(attacks).toEqual([
      ['n4', 1, 'K2', null],
      ['n3', 3, 'K1', '#'],
      ['n2', 5, 'K2', null],
      ['n4', 6, 'K1', '+'],
      ['n4', 7, 'K1', '-'],
      ['n3', 7, 'K2', null],
    ]);
  });

  it('datos por acción: servingSide, server, rotation y scoreBefore al inicio del rally', () => {
    const r4 = s.actions.filter((a) => a.rallyIndex === 4);
    expect(r4.map((a) => [a.servingSide, a.server, a.rotation, a.scoreBefore])).toEqual([
      ['us', 'n2', 6, score(2, 1)],
      ['us', 'n2', 6, score(2, 1)],
    ]);
    expect(s.actions.every((a) => a.setNumber === 1)).toBe(true);
    expect(s.actions.filter((a) => a.event.skill !== 'A').every((a) => a.phase === null)).toBe(
      true,
    );
  });

  it('origen de los puntos de cada lado', () => {
    const count = (side: 'us' | 'them') => {
      const out: Record<string, number> = {};
      for (const r of s.rallies) {
        if (r.winner === side && r.pointType) out[r.pointType] = (out[r.pointType] ?? 0) + 1;
      }
      return out;
    };
    expect(count('us')).toEqual({ attack: 3, block: 1 });
    expect(count('them')).toEqual({ ourError: 2, block: 1, attack: 1 });
  });

  it('sideout y break point por rotación', () => {
    const tally = (serving: 'us' | 'them') => {
      const out: Record<string, [number, number]> = {};
      for (const r of s.rallies.filter((x) => x.servingSide === serving)) {
        const key = String(r.rotation);
        const [won, tot] = out[key] ?? [0, 0];
        out[key] = [won + (r.winner === 'us' ? 1 : 0), tot + 1];
      }
      return out;
    };
    expect(tally('them')).toEqual({ '1': [1, 1], '6': [1, 2] });
    expect(tally('us')).toEqual({ '1': [1, 2], '6': [1, 2], '5': [0, 1] });
  });
});

describe('E12 — Deshacer y editar (sobre E10)', () => {
  it('quitar el último evento → 4–3, sacamos, sacador n3', () => {
    const s = replay(buildIndoorMatch(e10Events().slice(0, -1)));
    expect(s.currentSet?.score).toEqual(score(4, 3));
    expect(s.servingSide).toBe('us');
    expect(s.server).toBe('n3');
  });

  it('cambiar A n4 # de R1 por A n4 = → final 3–5', () => {
    const events: MatchEvent[] = e10Events();
    const target = events[3];
    if (target?.type !== 'action') throw new Error('fixture inesperado');
    events[3] = act('A', 'n4', '=', { id: target.id });
    const wrongServe = events[4];

    const s = replay(buildIndoorMatch(events));
    expect(s.rallies[0]).toMatchObject({ winner: 'them', scoreAfter: score(0, 1) });
    expect(s.rallies[1]).toMatchObject({
      servingSide: 'them',
      winner: 'them',
      scoreAfter: score(0, 2),
    });
    expect(s.diagnostics).toEqual([
      expect.objectContaining({
        eventId: wrongServe?.id,
        severity: 'warning',
        code: 'WRONG_SERVER',
      }),
    ]);
    expect(codes(s.diagnostics)).toEqual(['WRONG_SERVER']);
    expect(s.currentSet?.score).toEqual(score(3, 5));
    expect(s.servingSide).toBe('them');
    expect(s.lineup).toEqual(['n3', 'n4', 'n5', 'n6', 'n1', 'n2']);
  });
});
