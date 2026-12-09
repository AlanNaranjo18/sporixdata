import type { Zone } from '@/domain/types';

/**
 * Cancha horizontal (docs/03 §2): nosotros a la izquierda, red al centro, rival a la derecha.
 * Cada mitad es una rejilla 3×3: fila 0 = arriba; columna 0 = la más a la izquierda.
 */

/** Celda [fila, columna] de cada posición del lineup (índice 0 = P1) en nuestra mitad. */
export const POSITION_CELLS: Record<number, [number, number]> = {
  0: [2, 0], // P1 fondo, abajo
  1: [2, 2], // P2 red, abajo
  2: [1, 2], // P3 red, centro
  3: [0, 2], // P4 red, arriba
  4: [0, 0], // P5 fondo, arriba
  5: [1, 0], // P6 fondo, centro
};

/** Zonas de nuestra cancha vistas desde nuestro fondo (docs/01 §12). */
export const OUR_ZONES: Zone[][] = [
  [5, 7, 4],
  [6, 8, 3],
  [1, 9, 2],
];

/** Zonas de la cancha rival vistas desde su propio fondo (docs/01 §12). */
export const THEIR_ZONES: Zone[][] = [
  [2, 9, 1],
  [3, 8, 6],
  [4, 7, 5],
];

export function zoneCell(grid: Zone[][], zone: Zone): [number, number] {
  for (let r = 0; r < grid.length; r++) {
    const c = grid[r]?.indexOf(zone) ?? -1;
    if (c !== -1) return [r, c];
  }
  return [1, 1];
}
