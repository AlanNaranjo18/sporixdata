// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { replay } from '../replay';
import { rivalAttacks } from '../reports/maps';
import { act, buildIndoorMatch, er, pr, scoreCorrection, setStart } from './helpers';

/** docs/01 §12: ataques del rival = opponentPoint(attack) y D=, con zona rival → nuestra zona. */
const match = buildIndoorMatch([
  pr('attack', { startZone: 4, endZone: 5 }),
  act('D', 'n5', '=', { startZone: 2, endZone: 1 }),
  pr('serve', { startZone: 1, endZone: 6 }),
  pr('attack'),
  act('D', 'n6', '+', { startZone: 3, endZone: 6 }),
  er(),
  scoreCorrection(24, 4),
  er(),
  setStart(2, 'us'),
  pr('attack', { startZone: 4, endZone: 5 }),
]);
const state = replay(match);

describe('Ataques del rival (docs/01 §12)', () => {
  it('el partido de prueba tiene dos sets', () => {
    expect(state.sets.map((s) => s.setNumber)).toEqual([1, 2]);
    expect(state.diagnostics.filter((d) => d.severity === 'error')).toEqual([]);
  });

  it('todos los sets: calor en nuestra cancha, flechas desde la zona rival y sin zona aparte', () => {
    const { map } = rivalAttacks(match, state, null);
    expect(map.total).toBe(4);
    expect(map.withoutZone).toBe(1);
    expect(map.heat[5]).toBe(2);
    expect(map.heat[1]).toBe(1);
    expect(map.heat[6]).toBe(0);
    expect(map.maxHeat).toBe(2);
    expect(map.arrows).toEqual([
      { from: 2, to: 1, count: 1 },
      { from: 4, to: 5, count: 2 },
    ]);
  });

  it('atacante del rival: % por zona rival, "sin zona" al final', () => {
    expect(rivalAttacks(match, state, null).attackers).toEqual([
      { zone: 4, count: 2, share: 0.5 },
      { zone: 2, count: 1, share: 0.25 },
      { zone: null, count: 1, share: 0.25 },
    ]);
  });

  it('filtrado por set', () => {
    const set2 = rivalAttacks(match, state, 2);
    expect(set2.map.total).toBe(1);
    expect(set2.attackers).toEqual([{ zone: 4, count: 1, share: 1 }]);
    expect(rivalAttacks(match, state, 1).map.total).toBe(3);
  });

  it('sin ataques del rival queda vacío', () => {
    const empty = buildIndoorMatch([er()]);
    const r = rivalAttacks(empty, replay(empty), null);
    expect(r.map.total).toBe(0);
    expect(r.map.maxHeat).toBe(0);
    expect(r.attackers).toEqual([]);
  });
});
