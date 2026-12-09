// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { replay } from '../replay';
import {
  attackByPhase,
  attackByReception,
  receptionQuality,
  setterDistribution,
} from '../reports/attackStats';
import type { Evaluation } from '../types';
import { filterActions, filterRallies } from '../reports/filter';
import { formatEff, formatPct, ratio } from '../reports/format';
import { zoneMap } from '../reports/maps';
import { playerStats } from '../reports/playerStats';
import { progression } from '../reports/progression';
import { pointOrigin, scoreBySet, sideoutBreak } from '../reports/teamStats';
import { e10Events } from './fixtures';
import { act, buildIndoorMatch, er, INDOOR_PLAYERS, pr, setStart } from './helpers';

const ALL = { setNumber: null, rotation: null };
const e10 = () => replay(buildIndoorMatch(e10Events()));

describe('format', () => {
  it('ratio con tot 0 es null', () => {
    expect(ratio(1, 0)).toBeNull();
    expect(ratio(1, 4)).toBe(0.25);
  });
  it('porcentajes sin decimales y eficiencias con 2 decimales y coma', () => {
    expect(formatPct(null)).toBe('—');
    expect(formatPct(2 / 3)).toBe('67 %');
    expect(formatEff(null)).toBe('—');
    expect(formatEff(-0.25)).toBe('-0,25');
    expect(formatEff(1 / 6)).toBe('0,17');
    expect(formatEff(-0.001)).toBe('0,00');
    expect(formatEff(1)).toBe('1,00');
  });
});

describe('Reportes de E10 (docs/05)', () => {
  it('jugadores y totales del equipo', () => {
    const { rows, total } = playerStats(filterActions(e10().actions, ALL), INDOOR_PLAYERS);
    const byId = new Map(rows.map((r) => [r.playerId, r]));
    const n1 = byId.get('n1');
    const n2 = byId.get('n2');
    const n3 = byId.get('n3');
    const n4 = byId.get('n4');

    expect(total.serve).toEqual({ tot: 4, err: 1, ace: 0, eff: -0.25 });
    expect(total.reception.tot).toBe(3);
    expect(formatPct(total.reception.perf)).toBe('33 %');
    expect(formatPct(total.reception.pos)).toBe('67 %');
    expect(formatEff(total.reception.eff)).toBe('0,67');
    expect(n2?.reception.tot).toBe(2);
    expect(formatPct(n2?.reception.perf ?? null)).toBe('50 %');
    expect(formatPct(n2?.reception.pos ?? null)).toBe('50 %');
    expect(formatEff(n2?.reception.eff ?? null)).toBe('0,50');

    expect(n4?.attack).toMatchObject({ tot: 3, pts: 1, err: 0, blocked: 1 });
    expect(formatPct(n4?.attack.kill ?? null)).toBe('33 %');
    expect(formatEff(n4?.attack.eff ?? null)).toBe('0,00');
    expect(n3?.attack).toMatchObject({ tot: 2, pts: 2, kill: 1, eff: 1 });
    expect(n2?.attack).toMatchObject({ tot: 1, err: 1, eff: -1 });
    expect(total.attack).toMatchObject({ tot: 6, pts: 3, err: 1, blocked: 1, kill: 0.5 });
    expect(formatEff(total.attack.eff)).toBe('0,17');

    expect(n4?.block.pts).toBe(1);
    expect([n4?.points, n3?.points]).toEqual([2, 2]);
    expect([n1?.errors, n2?.errors, n4?.errors]).toEqual([1, 1, 1]);
    expect([n4?.balance, n3?.balance, n1?.balance, n2?.balance]).toEqual([1, 2, -1, -1]);
    expect(byId.get('n6')?.defense).toEqual({ tot: 2, failed: 0 });
    expect(total.errors).toBe(3);
    // Solo jugadores con acciones, ordenados por número.
    expect(rows.map((r) => r.playerId)).toEqual(['n1', 'n2', 'n3', 'n4', 'n5', 'n6']);
  });

  it('ataque por fase y por recepción', () => {
    const actions = e10().actions;
    const { K1, K2 } = attackByPhase(actions);
    expect(K1).toMatchObject({ tot: 3, pts: 1, blocked: 1, eff: 0 });
    expect(formatPct(K1.kill)).toBe('33 %');
    expect(K2).toMatchObject({ tot: 3, pts: 2, err: 1 });
    expect(formatPct(K2.kill)).toBe('67 %');
    expect(formatEff(K2.eff)).toBe('0,33');
    const rec = attackByReception(actions);
    expect([rec.good.tot, rec.good.eff]).toEqual([2, 0]);
    expect([rec.regular.tot, rec.regular.eff]).toEqual([0, null]);
    expect([rec.bad.tot, rec.bad.eff]).toEqual([1, 0]);
    expect(rec.none.tot).toBe(0);
  });

  it('origen de los puntos, sideout y break point', () => {
    const rallies = filterRallies(e10().rallies, ALL);
    expect(pointOrigin(rallies)).toEqual({
      us: { attack: 3, block: 1 },
      them: { ourError: 2, block: 1, attack: 1 },
    });
    const sb = sideoutBreak(rallies);
    expect(sb.sideout).toEqual({ won: 2, tot: 3 });
    expect(sb.break).toEqual({ won: 2, tot: 5 });
    expect(formatPct(ratio(sb.sideout.won, sb.sideout.tot))).toBe('67 %');
    expect(formatPct(ratio(sb.break.won, sb.break.tot))).toBe('40 %');
    expect(sb.byRotation).toEqual([
      { rotation: 1, sideout: { won: 1, tot: 1 }, break: { won: 1, tot: 2 } },
      { rotation: 5, sideout: { won: 0, tot: 0 }, break: { won: 0, tot: 1 } },
      { rotation: 6, sideout: { won: 1, tot: 2 }, break: { won: 1, tot: 2 } },
    ]);
  });

  it('evolución del marcador y marcador por set', () => {
    const state = e10();
    expect(progression(state.rallies, 1).map((p) => `${p.us}–${p.them}`)).toEqual([
      '1–0',
      '1–1',
      '2–1',
      '3–1',
      '3–2',
      '3–3',
      '4–3',
      '4–4',
    ]);
    expect(scoreBySet(state)).toEqual([{ setNumber: 1, us: 4, them: 4, winner: null }]);
  });

  it('filtro por rotación', () => {
    const state = e10();
    const rot6 = { setNumber: null, rotation: 6 };
    expect(filterRallies(state.rallies, rot6)).toHaveLength(4);
    expect(filterActions(state.actions, rot6).every((a) => a.rotation === 6)).toBe(true);
  });
});

describe('Distribución del armador y mapas', () => {
  const match = buildIndoorMatch([
    act('S', 'n1', '+', { startZone: 1, endZone: 5 }),
    act('D', 'n6', '+'),
    act('E', 'n1', '#'),
    act('A', 'n4', '#', { startZone: 4, endZone: 5 }),
    act('S', 'n1', '!', { startZone: 1, endZone: 6 }),
    act('D', 'n5', '+'),
    act('A', 'n3', '=', { startZone: 3 }),
    pr('attack'),
    act('R', 'n2', '+'),
    act('A', 'n4', '+', { startZone: 4, endZone: 1 }),
    act('D', 'n6', '+'),
    act('A', 'n2', '#'),
  ]);
  const state = replay(match);

  it('porcentaje de ataques por zona de inicio, por rotación y por fase', () => {
    const d = setterDistribution(state.actions);
    expect(d.all).toEqual([
      { zone: 4, count: 2, share: 0.5 },
      { zone: 3, count: 1, share: 0.25 },
      { zone: null, count: 1, share: 0.25 },
    ]);
    expect(d.byPhase.K1).toEqual([{ zone: 4, count: 1, share: 1 }]);
    expect(d.byPhase.K2.map((z) => z.zone)).toEqual([3, 4, null]);
    expect(d.byRotation.map((r) => r.rotation)).toEqual([1]);
  });

  it('mapa de saque: calor por zona de fin y flechas inicio → fin', () => {
    const m = zoneMap(state.actions, { skill: 'S', playerId: null });
    expect(m.total).toBe(2);
    expect(m.heat[5]).toBe(1);
    expect(m.heat[6]).toBe(1);
    expect(m.maxHeat).toBe(1);
    expect(m.arrows).toEqual([
      { from: 1, to: 5, count: 1 },
      { from: 1, to: 6, count: 1 },
    ]);
    expect(m.withoutZone).toBe(0);
  });

  it('mapa de ataque filtrado por jugador; sin zona se cuenta aparte', () => {
    const all = zoneMap(state.actions, { skill: 'A', playerId: null });
    expect(all.total).toBe(4);
    expect(all.withoutZone).toBe(2);
    expect(all.heat[5]).toBe(1);
    const n4 = zoneMap(state.actions, { skill: 'A', playerId: 'n4' });
    expect(n4.arrows).toEqual([
      { from: 4, to: 1, count: 1 },
      { from: 4, to: 5, count: 1 },
    ]);
  });

  it('marcador por set con un set terminado y jugador desconocido en la tabla', () => {
    const m = buildIndoorMatch([
      act('S', null, '#'),
      act('S', 'n1', '='),
      { id: 'sc', ts: '2026-12-08T12:00:00.000Z', type: 'scoreCorrection', us: 24, them: 1 },
      er(),
      setStart(2, 'them'),
    ]);
    const s = replay(m);
    expect(scoreBySet(s)).toEqual([
      { setNumber: 1, us: 25, them: 1, winner: 'us' },
      { setNumber: 2, us: 0, them: 0, winner: null },
    ]);
    const { rows, total } = playerStats(
      filterActions(s.actions, { setNumber: 1, rotation: null }),
      INDOOR_PLAYERS,
    );
    expect(rows.map((r) => r.playerId)).toEqual(['n1', null]);
    expect(total.serve).toMatchObject({ tot: 2, ace: 1, err: 1 });
  });
});

describe('Casos borde de los reportes', () => {
  it('calidad de recepción', () => {
    expect(
      ['#', '+', '!', '-', '/', '=', null].map((e) => receptionQuality(e as Evaluation | null)),
    ).toEqual(['good', 'good', 'regular', 'bad', 'bad', 'none', 'none']);
  });

  it('rally abierto: no cuenta en origen ni en evolución; jugador fuera de la plantilla va antes del desconocido', () => {
    const state = replay(
      buildIndoorMatch([
        act('S', 'n1', '#'),
        act('S', 'n1', '+'),
        act('D', 'x9', '+'),
        act('D', null, '-'),
      ]),
    );
    expect(pointOrigin(state.rallies)).toEqual({ us: { ace: 1 }, them: {} });
    expect(progression(state.rallies, 1)).toEqual([{ index: 1, us: 1, them: 0 }]);
    expect(progression(state.rallies, 2)).toEqual([]);
    const { rows, total } = playerStats(state.actions, INDOOR_PLAYERS);
    expect(rows.map((r) => r.playerId)).toEqual(['n1', 'x9', null]);
    expect(total.defense).toEqual({ tot: 2, failed: 0 });
    expect(total.errors).toBe(0);
  });
});
