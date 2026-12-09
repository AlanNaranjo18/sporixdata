import type { Lineup } from '../types';

/** Índices de los delanteros (P2, P3, P4). */
export const FRONT_ROW_INDEXES: readonly number[] = [1, 2, 3];
/** Índice de P4: si el líbero llega aquí al rotar, sale solo. */
export const LIBERO_AUTO_OUT_INDEX = 3;

/** Al ganar el saque: el de P2 pasa a P1. */
export const rotate = (l: Lineup): Lineup => [l[1], l[2], l[3], l[4], l[5], l[0]];

/** Rotación 1–6 = posición del armador (`índice + 1`), o `null` si no está en cancha. */
export function rotationOf(lineup: Lineup, setterId: string | null): number | null {
  if (setterId === null) return null;
  const index = lineup.indexOf(setterId);
  return index === -1 ? null : index + 1;
}

/** Rotación siguiente cuando el armador no está en cancha: se resta 1 y de 1 pasa a 6. */
export const previousRotation = (rotation: number): number => (rotation === 1 ? 6 : rotation - 1);

export const isFrontRow = (index: number): boolean => FRONT_ROW_INDEXES.includes(index);

export function replaceAt(lineup: Lineup, index: number, id: string): Lineup {
  const copy: Lineup = [...lineup];
  copy[index] = id;
  return copy;
}

export function isValidLineup(lineup: readonly string[] | undefined): lineup is Lineup {
  return lineup !== undefined && lineup.length === 6 && new Set(lineup).size === 6;
}
