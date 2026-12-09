/**
 * Mapa térmico compartido por la pantalla (SVG) y el PDF (canvas): cada acción es un punto difuminado;
 * donde se acumulan, la densidad sube y se tiñe de azul (poco) → amarillo → naranja → rojo (mucho).
 */

/** Rampa de color: 6 valores por canal que recorren la densidad de 0 a 1 (como `feFuncX type="table"`). */
export const THERMAL_TABLES = {
  r: [0.55, 0.58, 0.99, 0.98, 0.93, 0.8],
  g: [0.75, 0.8, 0.86, 0.55, 0.18, 0.08],
  b: [0.95, 0.98, 0.2, 0.1, 0.1, 0.1],
  a: [0, 0.5, 0.82, 0.9, 0.93, 0.95],
} as const;

/** Puntos que dibuja la zona más caliente; con opacidad DOT_ALPHA, al sumarse llegan al rojo. */
export const HEAT_DOTS = 7;
export const DOT_ALPHA = 0.42;
/** Radio de cada punto en unidades de cancha (una zona mide 100). */
export const DOT_RADIUS = 30;
/** Trayectorias que se dibujan como máximo (las más frecuentes). */
export const MAX_ARROWS = 8;
/** Ángulo áureo: reparte los puntos de una zona en espiral, sin azar (la imagen es estable). */
const GOLDEN = 2.399963;

/** Cantidad de puntos de una zona, relativa a la zona con más acciones. */
export function dotsFor(count: number, maxHeat: number): number {
  return count === 0 ? 0 : Math.max(1, Math.round((HEAT_DOTS * count) / Math.max(1, maxHeat)));
}

/** Puntos de calor de una zona: `count` posiciones alrededor del centro. */
export function heatPoints(
  cx: number,
  cy: number,
  count: number,
  seed: number,
): [number, number][] {
  return Array.from({ length: count }, (_, k) => {
    const angle = seed * 1.7 + k * GOLDEN;
    const radius = Math.min(34, 13 * Math.sqrt(k + 0.4));
    return [cx + Math.cos(angle) * radius, cy + Math.sin(angle) * radius * 0.85];
  });
}

/** Solo las trayectorias principales, para que la cancha se siga leyendo con muchos datos. */
export function mainArrows<T extends { count: number }>(arrows: readonly T[]): T[] {
  return [...arrows]
    .sort((a, b) => b.count - a.count)
    .filter((a, i, all) => i < MAX_ARROWS && a.count >= (all[0]?.count ?? 0) * 0.25);
}

/** Interpolación lineal en una tabla de 6 valores (t de 0 a 1). */
function table(values: readonly number[], t: number): number {
  const x = Math.min(1, Math.max(0, t)) * (values.length - 1);
  const i = Math.min(values.length - 2, Math.floor(x));
  const lo = values[i] ?? 0;
  const hi = values[i + 1] ?? lo;
  return lo + (hi - lo) * (x - i);
}

/** Color RGBA (0–255) para una densidad de 0 a 1. */
export function thermalColor(t: number): [number, number, number, number] {
  return [
    Math.round(table(THERMAL_TABLES.r, t) * 255),
    Math.round(table(THERMAL_TABLES.g, t) * 255),
    Math.round(table(THERMAL_TABLES.b, t) * 255),
    Math.round(table(THERMAL_TABLES.a, t) * 255),
  ];
}

/**
 * Imagen RGBA del mapa térmico (`width × height` píxeles; `scale` = píxeles por unidad de cancha).
 * Cada punto aporta `DOT_ALPHA` con un borde suave; los puntos se componen como capas
 * (`1 − Π(1 − a)`), igual que en el SVG.
 */
export function thermalPixels(
  points: readonly [number, number][],
  width: number,
  height: number,
  scale: number,
): Uint8ClampedArray {
  const data = new Uint8ClampedArray(width * height * 4);
  if (points.length === 0) return data;
  const radius = DOT_RADIUS * scale;
  const soft = 4.5 * scale;
  const reach = radius + soft * 5;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      let clear = 1;
      for (const [px, py] of points) {
        const dx = x - px * scale;
        const dy = y - py * scale;
        if (Math.abs(dx) > reach || Math.abs(dy) > reach) continue;
        const d = Math.sqrt(dx * dx + dy * dy);
        const k = 1 / (1 + Math.exp((d - radius) / soft));
        clear *= 1 - DOT_ALPHA * k;
      }
      const density = 1 - clear;
      if (density < 0.04) continue;
      const [r, g, b, a] = thermalColor(density);
      const o = (y * width + x) * 4;
      data[o] = r;
      data[o + 1] = g;
      data[o + 2] = b;
      data[o + 3] = a;
    }
  }
  return data;
}
