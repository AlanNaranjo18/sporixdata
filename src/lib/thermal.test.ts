// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { dotsFor, heatPoints, mainArrows, thermalColor, thermalPixels } from './thermal';

describe('mapa térmico', () => {
  it('la zona más caliente dibuja 7 puntos y las demás se escalan (mínimo 1)', () => {
    expect(dotsFor(0, 10)).toBe(0);
    expect(dotsFor(10, 10)).toBe(7);
    expect(dotsFor(1, 10)).toBe(1);
    expect(dotsFor(5, 10)).toBe(4);
  });

  it('los puntos de una zona quedan cerca del centro y son estables', () => {
    const pts = heatPoints(50, 50, 7, 3);
    expect(pts).toEqual(heatPoints(50, 50, 7, 3));
    for (const [x, y] of pts) expect(Math.hypot(x - 50, y - 50)).toBeLessThanOrEqual(34);
  });

  it('rampa: transparente sin densidad, amarilla a media y roja al máximo', () => {
    expect(thermalColor(0)[3]).toBe(0);
    const [r, g, b] = thermalColor(0.4);
    expect(r).toBeGreaterThan(240);
    expect(g).toBeGreaterThan(200);
    expect(b).toBeLessThan(60);
    const [rr, gg] = thermalColor(1);
    expect(rr).toBeGreaterThan(190);
    expect(gg).toBeLessThan(30);
  });

  it('más puntos encimados, más densidad (más rojo); lejos, transparente', () => {
    const one = thermalPixels([[10, 10]], 20, 20, 1);
    const many = thermalPixels(
      [
        [10, 10],
        [10, 10],
        [10, 10],
        [10, 10],
      ],
      20,
      20,
      1,
    );
    const at = (x: number, y: number) => (y * 20 + x) * 4;
    expect(many[at(10, 10) + 1]).toBeLessThan(one[at(10, 10) + 1] ?? 0);
    expect(thermalPixels([], 4, 4, 1).every((v) => v === 0)).toBe(true);
    const far = thermalPixels([[200, 200]], 4, 4, 1);
    expect(far.every((v) => v === 0)).toBe(true);
  });

  it('solo las 8 trayectorias más frecuentes y con al menos 25 % de la mayor', () => {
    const arrows = Array.from({ length: 12 }, (_, i) => ({ count: 12 - i }));
    expect(mainArrows(arrows).map((a) => a.count)).toEqual([12, 11, 10, 9, 8, 7, 6, 5]);
    expect(mainArrows([{ count: 8 }, { count: 1 }])).toHaveLength(1);
  });
});
