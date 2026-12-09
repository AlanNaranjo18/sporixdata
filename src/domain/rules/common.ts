import { BEACH_SET_POINTS, MATCH_FORMATS, MIN_POINT_DIFFERENCE } from '../constants';
import { assertNever } from '../assertNever';
import type { Match, MatchEvent, PointType, Side } from '../types';

export const opp = (side: Side): Side => (side === 'us' ? 'them' : 'us');

/** docs/01 §4: lado que gana el punto con este evento, o `null` si el rally sigue. */
export function pointFor(event: MatchEvent): Side | null {
  switch (event.type) {
    case 'action':
      if (event.evaluation === '=') return 'them';
      if (event.skill === 'A' && event.evaluation === '/') return 'them';
      if (
        event.evaluation === '#' &&
        (event.skill === 'S' || event.skill === 'A' || event.skill === 'B')
      ) {
        return 'us';
      }
      return null;
    case 'opponentError':
      return 'us';
    case 'opponentPoint':
      return 'them';
    default:
      return null;
  }
}

/** docs/01 §6: tipo de punto para un evento que da punto. */
export function pointTypeFor(event: MatchEvent): PointType | null {
  switch (event.type) {
    case 'opponentError':
      return 'opponentError';
    case 'opponentPoint':
      return event.how;
    case 'action': {
      const winner = pointFor(event);
      if (winner === 'us') {
        if (event.skill === 'S') return 'ace';
        if (event.skill === 'A') return 'attack';
        return 'block';
      }
      if (winner === 'them') {
        if (event.skill === 'R') return 'serve';
        if (event.skill === 'A' && event.evaluation === '/') return 'block';
        if (event.skill === 'D') return 'attack';
        return 'ourError';
      }
      return null;
    }
    default:
      return null;
  }
}

export const setsToWin = (match: Match): number => MATCH_FORMATS[match.modality].setsToWin;

/** Puntos para ganar el set `setNumber` (desde 1). El set decisivo va a 15. */
export function setTarget(match: Match, setNumber: number): number {
  const format = MATCH_FORMATS[match.modality];
  if (setNumber === format.setsToWin * 2 - 1) return format.decisiveSetPoints;
  switch (match.modality) {
    case 'indoor':
      return match.setPoints;
    case 'beach':
      return BEACH_SET_POINTS;
    default:
      return assertNever(match.modality);
  }
}

/** Devuelve el ganador si el set terminó (objetivo alcanzado con 2 de diferencia). */
export function isSetOver(score: Record<Side, number>, target: number): Side | null {
  const lead = score.us - score.them;
  if (score.us >= target && lead >= MIN_POINT_DIFFERENCE) return 'us';
  if (score.them >= target && -lead >= MIN_POINT_DIFFERENCE) return 'them';
  return null;
}
