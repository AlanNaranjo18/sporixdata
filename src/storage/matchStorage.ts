import { EVALUATIONS, KINDS, SKILLS } from '@/domain/constants';
import type { Match } from '@/domain/types';
import { isPlayer } from './rosterStorage';
import {
  isOneOf,
  isRecord,
  isString,
  isStringArray,
  readJson,
  removeKey,
  writeJson,
  type ReadResult,
} from './safeStorage';

export const MATCH_KEY = 'sporixdata:v1:match';
export const MATCH_LOAD_ERROR = 'No se pudo recuperar el partido anterior';

const SIDES = ['us', 'them'] as const;
const HOWS = ['attack', 'serve', 'block', 'other'] as const;
const ZONES = [1, 2, 3, 4, 5, 6, 7, 8, 9];

const isInt = (v: unknown): v is number => typeof v === 'number' && Number.isInteger(v);
const optional = (v: unknown, check: (x: unknown) => boolean): boolean =>
  v === undefined || check(v);
const isLineup = (v: unknown): boolean => isStringArray(v) && v.length === 6;
const isPair = (v: unknown): boolean => isStringArray(v) && v.length === 2;
const isZone = (v: unknown): boolean => typeof v === 'number' && ZONES.includes(v);

function isEvent(v: unknown): boolean {
  if (!isRecord(v) || !isString(v.id) || !isString(v.ts)) return false;
  switch (v.type) {
    case 'setStart':
      return (
        isInt(v.setNumber) &&
        isOneOf(SIDES, v.firstServe) &&
        optional(v.lineup, isLineup) &&
        optional(v.setterId, isString) &&
        optional(v.liberoIds, isStringArray) &&
        optional(v.servingOrder, isPair)
      );
    case 'action':
      return (
        (v.playerId === null || isString(v.playerId)) &&
        isOneOf(SKILLS, v.skill) &&
        isOneOf(EVALUATIONS, v.evaluation) &&
        optional(v.kind, (k) => isOneOf(KINDS, k)) &&
        optional(v.startZone, isZone) &&
        optional(v.endZone, isZone) &&
        optional(v.note, isString)
      );
    case 'opponentPoint':
      return isOneOf(HOWS, v.how) && optional(v.startZone, isZone) && optional(v.endZone, isZone);
    case 'opponentError':
      return true;
    case 'substitution':
      return isString(v.outId) && isString(v.inId);
    case 'liberoIn':
      return isString(v.liberoId) && isString(v.replacedId);
    case 'liberoOut':
      return isString(v.liberoId);
    case 'setterChange':
      return isString(v.playerId);
    case 'timeout':
      return isOneOf(SIDES, v.side);
    case 'scoreCorrection':
      return isInt(v.us) && isInt(v.them);
    case 'lineupCorrection':
      return (
        optional(v.lineup, isLineup) &&
        optional(v.servingOrder, isPair) &&
        optional(v.servingSide, (s) => isOneOf(SIDES, s))
      );
    case 'setEnd':
      return v.reason === 'manual';
    default:
      return false;
  }
}

/** Valida la forma de un partido leído de localStorage (schemaVersion 1). */
export function isMatch(v: unknown): v is Match {
  return (
    isRecord(v) &&
    v.schemaVersion === 1 &&
    isString(v.id) &&
    isOneOf(['indoor', 'beach'] as const, v.modality) &&
    isString(v.date) &&
    (v.teamName === undefined || isString(v.teamName)) &&
    isString(v.opponentName) &&
    isString(v.competition) &&
    (v.setPoints === 25 || v.setPoints === 21) &&
    Array.isArray(v.players) &&
    v.players.every(isPlayer) &&
    Array.isArray(v.events) &&
    v.events.every(isEvent) &&
    isString(v.createdAt) &&
    isString(v.updatedAt)
  );
}

export const loadMatch = (): ReadResult<Match> => readJson(MATCH_KEY, isMatch);
export const saveMatch = (match: Match): boolean => writeJson(MATCH_KEY, match);
export const clearMatch = (): void => removeKey(MATCH_KEY);
