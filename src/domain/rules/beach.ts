import type { Side } from '../types';

/** Cada cuántos puntos (suma del marcador) se cambia de cancha: sets normales y set decisivo. */
export const SWITCH_SIDES_EVERY = { regular: 7, decisive: 5 } as const;
/** Suma del marcador en la que hay tiempo técnico (solo sets normales). */
export const TECHNICAL_TIMEOUT_AT = 21;

export type BeachNotice = 'TECHNICAL_TIMEOUT' | 'SWITCH_SIDES';

/** El orden de saque debe tener 2 jugadores distintos. */
export function isValidServingOrder(
  order: readonly string[] | undefined,
): order is [string, string] {
  return order !== undefined && order.length === 2 && order[0] !== order[1];
}

/** Avisos después de un punto (docs/01 §8). Se llama solo si el set sigue en juego. */
export function beachPointNotices(score: Record<Side, number>, decisive: boolean): BeachNotice[] {
  const sum = score.us + score.them;
  const notices: BeachNotice[] = [];
  if (!decisive && sum === TECHNICAL_TIMEOUT_AT) notices.push('TECHNICAL_TIMEOUT');
  const every = decisive ? SWITCH_SIDES_EVERY.decisive : SWITCH_SIDES_EVERY.regular;
  if (sum > 0 && sum % every === 0) notices.push('SWITCH_SIDES');
  return notices;
}
