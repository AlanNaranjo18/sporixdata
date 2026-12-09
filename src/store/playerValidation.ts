import { MAX_JERSEY_NUMBER, MIN_JERSEY_NUMBER } from '@/domain/constants';
import type { Player, Role } from '@/domain/types';

export interface PlayerDraft {
  number: number | null;
  name: string;
  role: Role;
}

export type PlayerErrors = Partial<Record<'number' | 'name', string>>;

/** Número único 0–99 y nombre obligatorio (docs/04, Fase 2). */
export function validatePlayer(
  draft: PlayerDraft,
  players: Player[],
  editingId?: string,
): PlayerErrors {
  const errors: PlayerErrors = {};
  const { number } = draft;
  if (
    number === null ||
    !Number.isInteger(number) ||
    number < MIN_JERSEY_NUMBER ||
    number > MAX_JERSEY_NUMBER
  ) {
    errors.number = `El número debe estar entre ${MIN_JERSEY_NUMBER} y ${MAX_JERSEY_NUMBER}`;
  } else if (players.some((p) => p.number === number && p.id !== editingId)) {
    errors.number = `El número ${number} ya está en la plantilla`;
  }
  if (draft.name.trim() === '') errors.name = 'El nombre es obligatorio';
  return errors;
}

export const hasErrors = (errors: PlayerErrors): boolean => Object.keys(errors).length > 0;
