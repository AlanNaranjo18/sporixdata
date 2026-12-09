import type { Match, MatchState, Skill } from './types';

export interface Suggestion {
  skill: Skill;
  /** Jugador preseleccionado, o `null` si no hay sugerencia de jugador. */
  playerId: string | null;
}

/**
 * Siguiente fundamento y jugador sugeridos (docs/03 §4). `null` si no hay set en juego.
 */
export function suggestNext(state: MatchState, match: Match): Suggestion | null {
  if (state.currentSet === null) return null;

  const rally = state.currentRally;
  const lastId = rally?.actionIds[rally.actionIds.length - 1];
  const last = lastId === undefined ? undefined : findAction(state, lastId);

  if (last === undefined) {
    return state.servingSide === 'us'
      ? { skill: 'S', playerId: state.server }
      : { skill: 'R', playerId: null };
  }

  const { skill, evaluation } = last.event;
  const setter =
    match.modality === 'beach'
      ? partnerOf(state, last.event.playerId)
      : setterOnCourt(state, match);
  switch (skill) {
    case 'S':
    case 'B':
      return { skill: 'D', playerId: null };
    case 'R':
    case 'D':
    case 'F':
      return evaluation === '/' ? { skill: 'D', playerId: null } : { skill: 'E', playerId: setter };
    case 'E':
      return { skill: 'A', playerId: null };
    case 'A':
      return { skill: 'D', playerId: null };
  }
}

function findAction(state: MatchState, eventId: string) {
  for (let i = state.actions.length - 1; i >= 0; i--) {
    const action = state.actions[i];
    if (action?.event.id === eventId) return action;
  }
  return undefined;
}

function setterOnCourt(state: MatchState, match: Match): string | null {
  if (match.modality !== 'indoor') return null;
  const { setterId, lineup } = state;
  return setterId !== null && lineup?.includes(setterId) === true ? setterId : null;
}

/** Playa: el compañero de quien hizo la acción (o `null` si no es de la pareja). */
function partnerOf(state: MatchState, playerId: string | null): string | null {
  const order = state.servingOrder;
  if (order === null || playerId === null || !order.includes(playerId)) return null;
  return order[0] === playerId ? order[1] : order[0];
}
