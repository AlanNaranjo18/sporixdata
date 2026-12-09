import {
  ALLOWED_EVALS,
  EVALUATIONS,
  KINDS,
  KINDS_BY_SKILL,
  SKILLS,
  SKILL_LABELS,
} from './constants';
import type { Evaluation, Kind, Match, Skill, Zone } from './types';

export type ParsedCommand =
  | {
      type: 'action';
      playerId: string | null;
      skill: Skill;
      evaluation: Evaluation;
      kind?: Kind;
      startZone?: Zone;
      endZone?: Zone;
    }
  | { type: 'opponentError' }
  | { type: 'opponentPoint'; how: 'attack' | 'serve' | 'block' | 'other' }
  | { type: 'undo' };

export type ParseResult = { ok: true; command: ParsedCommand } | { ok: false; error: string };

const COMMANDS: Record<string, ParsedCommand> = {
  er: { type: 'opponentError' },
  pr: { type: 'opponentPoint', how: 'other' },
  pra: { type: 'opponentPoint', how: 'attack' },
  prs: { type: 'opponentPoint', how: 'serve' },
  prb: { type: 'opponentPoint', how: 'block' },
  u: { type: 'undo' },
};

const UNKNOWN_PLAYER = '00';
const ZONES: readonly Zone[] = [1, 2, 3, 4, 5, 6, 7, 8, 9];

const fail = (error: string): ParseResult => ({ ok: false, error });

const findIn = <T extends string>(list: readonly T[], value: string | undefined): T | undefined =>
  list.find((item) => item === value);

/**
 * Código rápido (docs/01 §13): `jugador fundamento [tipo] evaluacion [zonaInicio] [zonaFin]`,
 * o uno de los comandos `er`, `pr`, `pra`, `prs`, `prb`, `u`. Sin distinguir mayúsculas.
 */
export function parseCode(text: string, match: Match): ParseResult {
  const input = text.trim().toUpperCase();
  if (input === '') return fail('El código está vacío');

  const command = COMMANDS[input.toLowerCase()];
  if (command !== undefined) return { ok: true, command };

  const playerMatch = /^\d{1,2}/.exec(input);
  if (playerMatch === null) return fail('Falta el número del jugador');
  const playerText = playerMatch[0];
  let rest = input.slice(playerText.length);

  const skillChar = rest[0];
  if (skillChar === undefined) return fail('Falta el fundamento');
  const skill = findIn(SKILLS, skillChar);
  if (skill === undefined) return fail(`Fundamento inválido: «${skillChar}»`);
  rest = rest.slice(1);

  let kind: Kind | undefined;
  const kindCandidate = findIn(KINDS, rest[0]);
  if (kindCandidate !== undefined) {
    if (!KINDS_BY_SKILL[skill].includes(kindCandidate)) {
      return fail(`El tipo ${kindCandidate} no está permitido para ${SKILL_LABELS[skill]}`);
    }
    kind = kindCandidate;
    rest = rest.slice(1);
  }

  const evalChar = rest[0];
  if (evalChar === undefined) return fail('Falta la evaluación');
  const evaluation = findIn(EVALUATIONS, evalChar);
  if (evaluation === undefined) return fail(`Evaluación inválida: «${evalChar}»`);
  if (!ALLOWED_EVALS[skill].includes(evaluation)) {
    return fail(`La evaluación ${evaluation} no está permitida para ${SKILL_LABELS[skill]}`);
  }
  rest = rest.slice(1);

  if (rest.length > 2) return fail(`Zona inválida: «${rest}» (máximo dos zonas)`);
  const zones: Zone[] = [];
  for (const char of rest) {
    const zone = ZONES.find((z) => String(z) === char);
    if (zone === undefined) return fail(`Zona inválida: «${char}» (debe ser de 1 a 9)`);
    zones.push(zone);
  }

  let playerId: string | null = null;
  if (playerText !== UNKNOWN_PLAYER) {
    const number = Number(playerText);
    const player = match.players.find((p) => p.number === number);
    if (player === undefined) {
      const where = match.modality === 'beach' ? 'la pareja' : 'la plantilla';
      return fail(`El número ${number} no está en ${where}`);
    }
    playerId = player.id;
  }

  const [startZone, endZone] = zones;
  return {
    ok: true,
    command: {
      type: 'action',
      playerId,
      skill,
      evaluation,
      ...(kind !== undefined && { kind }),
      ...(startZone !== undefined && { startZone }),
      ...(endZone !== undefined && { endZone }),
    },
  };
}
