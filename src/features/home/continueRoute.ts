import { ROUTES } from '@/app/routes';
import type { MatchState } from '@/domain/types';

/** A dónde lleva "Continuar partido" según el estado. */
export function continueRoute(state: MatchState): string {
  if (state.finished) return ROUTES.report;
  if (state.currentSet !== null) return ROUTES.scouting;
  return ROUTES.setStart;
}
