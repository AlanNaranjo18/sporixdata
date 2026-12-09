import { MAX_JERSEY_NUMBER, MIN_JERSEY_NUMBER, ROLES } from '@/domain/constants';
import type { Player } from '@/domain/types';
import { isOneOf, isRecord, isString, readJson, writeJson, type ReadResult } from './safeStorage';

export const ROSTER_KEY = 'sporixdata:v1:roster';

export function isPlayer(v: unknown): v is Player {
  return (
    isRecord(v) &&
    isString(v.id) &&
    typeof v.number === 'number' &&
    Number.isInteger(v.number) &&
    v.number >= MIN_JERSEY_NUMBER &&
    v.number <= MAX_JERSEY_NUMBER &&
    isString(v.name) &&
    isOneOf(ROLES, v.role)
  );
}

const isRoster = (v: unknown): v is Player[] => Array.isArray(v) && v.every(isPlayer);

export const loadRoster = (): ReadResult<Player[]> => readJson(ROSTER_KEY, isRoster);
export const saveRoster = (players: Player[]): boolean => writeJson(ROSTER_KEY, players);
