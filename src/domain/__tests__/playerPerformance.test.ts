// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { replay } from '../replay';
import { playerPerformance } from '../reports/playerStats';
import { act, buildIndoorMatch, er, setStart, setEnd } from './helpers';

describe('playerPerformance: rendimiento de un jugador por set y en el partido', () => {
  const state = replay(
    buildIndoorMatch([
      setStart(1, 'us'),
      act('S', 'n1', '#'),
      act('S', 'n1', '='),
      act('R', 'n4', '#'),
      act('E', 'n1', '+'),
      act('A', 'n4', '#'),
      setEnd(),
      setStart(2, 'them'),
      act('R', 'n4', '='),
      er(),
      act('S', 'n2', '+'),
      er(),
      setEnd(),
      setStart(3, 'us'),
      act('S', 'n1', '!'),
      act('A', 'n4', '/'),
    ]),
  );

  it('una fila por set jugado (también los sets sin acciones del jugador) y el total', () => {
    const p = playerPerformance(state, 'n4');
    expect(p.bySet.map((s) => s.setNumber)).toEqual([1, 2, 3]);
    expect(p.bySet[0]?.line.attack.pts).toBe(1);
    expect(p.bySet[0]?.line.reception.perf).toBe(1);
    expect(p.bySet[1]?.line.reception.err).toBe(1);
    expect(p.bySet[1]?.line.points).toBe(0);
    expect(p.bySet[2]?.line.attack.blocked).toBe(1);
    expect(p.match.points).toBe(1);
    expect(p.match.errors).toBe(2);
    expect(p.match.balance).toBe(-1);
    expect(p.match.reception.tot).toBe(2);
  });

  it('el set en curso también cuenta', () => {
    const p = playerPerformance(state, 'n1');
    expect(p.bySet.map((s) => s.line.serve.tot)).toEqual([2, 0, 1]);
    expect(p.match.serve.ace).toBe(1);
  });

  it('jugador sin acciones: todo en cero', () => {
    const p = playerPerformance(state, 'n6');
    expect(p.match.points).toBe(0);
    expect(p.match.serve.eff).toBeNull();
    expect(p.bySet).toHaveLength(3);
  });
});
