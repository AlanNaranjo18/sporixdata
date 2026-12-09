import type { MatchState } from '@/domain/types';

/** Opciones del filtro de set: un elemento por set iniciado. */
export function setOptions(state: MatchState) {
  return state.sets.map((s) => ({ value: s.setNumber, label: `Set ${s.setNumber}` }));
}
