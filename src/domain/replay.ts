import { ALLOWED_EVALS, KINDS_BY_SKILL, MATCH_FORMATS, MAX_SUBS_PER_SET } from './constants';
import { assertNever } from './assertNever';
import { beachPointNotices, isValidServingOrder, type BeachNotice } from './rules/beach';
import { isSetOver, pointFor, pointTypeFor, setsToWin, setTarget } from './rules/common';
import {
  LIBERO_AUTO_OUT_INDEX,
  isFrontRow,
  isValidLineup,
  previousRotation,
  replaceAt,
  rotate,
  rotationOf,
} from './rules/indoor';
import type {
  ActionEvent,
  Diagnostic,
  EnrichedAction,
  Evaluation,
  Lineup,
  Match,
  MatchEvent,
  MatchState,
  PointType,
  Rally,
  SetState,
  Side,
  Skill,
} from './types';

/** Fundamentos que abren una posesión nueva (docs/01 §9). */
const POSSESSION_OPENERS: ReadonlySet<Skill> = new Set(['S', 'R', 'D', 'F', 'B']);

interface Possession {
  /** Número de posesión dentro del rally (0 = la primera). */
  index: number;
  /** Evaluación de la R que abrió la posesión, o `null` si no empezó con R. */
  receptionEval: Evaluation | null;
  startsWithReception: boolean;
}

/** Estado mutable interno del replay. Nunca sale de este módulo. */
interface Working {
  match: Match;
  sets: SetState[];
  current: SetState | null;
  setsWon: Record<Side, number>;
  finished: boolean;
  winner: Side | null;
  servingSide: Side | null;
  server: string | null;
  lineup: Lineup | null;
  setterId: string | null;
  rotation: number | null;
  liberoOnCourt: { liberoId: string; replacedId: string } | null;
  servingOrder: [string, string] | null;
  nextServerIndex: 0 | 1 | null;
  rallies: Rally[];
  openRally: Rally | null;
  ralliesInSet: number;
  possession: Possession | null;
  possessionsInRally: number;
  actions: EnrichedAction[];
  diagnostics: Diagnostic[];
  setterMissingWarned: boolean;
  liberoServingWarned: boolean;
}

/**
 * Calcula el estado del partido a partir de sus eventos (docs/01, docs/02 §3).
 * Pura y determinista: sin fechas, aleatoriedad ni APIs del navegador.
 */
export function replay(match: Match): MatchState {
  const w: Working = {
    match,
    sets: [],
    current: null,
    setsWon: { us: 0, them: 0 },
    finished: false,
    winner: null,
    servingSide: null,
    server: null,
    lineup: null,
    setterId: null,
    rotation: null,
    liberoOnCourt: null,
    servingOrder: null,
    nextServerIndex: null,
    rallies: [],
    openRally: null,
    ralliesInSet: 0,
    possession: null,
    possessionsInRally: 0,
    actions: [],
    diagnostics: [],
    setterMissingWarned: false,
    liberoServingWarned: false,
  };

  for (const event of match.events) {
    processEvent(w, event);
  }

  return {
    sets: w.sets,
    currentSet: w.current,
    setsWon: w.setsWon,
    finished: w.finished,
    winner: w.winner,
    servingSide: w.servingSide,
    server: w.server,
    lineup: w.lineup,
    setterId: w.setterId,
    rotation: w.rotation,
    liberoOnCourt: w.liberoOnCourt,
    servingOrder: w.servingOrder,
    nextServerIndex: w.nextServerIndex,
    rallies: w.rallies,
    currentRally: w.openRally,
    actions: w.actions,
    diagnostics: w.diagnostics,
  };
}

function diag(
  w: Working,
  event: MatchEvent,
  severity: Diagnostic['severity'],
  code: string,
  message: string,
): void {
  w.diagnostics.push({ eventId: event.id, severity, code, message });
}

function processEvent(w: Working, event: MatchEvent): void {
  if (event.type === 'setStart') {
    startSet(w, event);
    return;
  }
  if (w.current === null) {
    diag(w, event, 'error', 'SET_NOT_STARTED', 'No hay un set en juego; el evento se ignora.');
    return;
  }

  switch (event.type) {
    case 'action':
      handleAction(w, event);
      break;
    case 'opponentError':
    case 'opponentPoint':
      ensureOpenRally(w);
      awardPoint(w, event);
      break;
    case 'substitution':
    case 'liberoIn':
    case 'liberoOut':
    case 'setterChange':
      if (w.match.modality === 'beach') {
        diag(w, event, 'error', 'INVALID_FOR_BEACH', 'Este evento no existe en playa; se ignora.');
        break;
      }
      if (event.type === 'substitution') handleSubstitution(w, event);
      else if (event.type === 'liberoIn') handleLiberoIn(w, event);
      else if (event.type === 'liberoOut') handleLiberoOut(w, event);
      else handleSetterChange(w, event);
      break;
    case 'timeout':
      handleTimeout(w, w.current, event);
      break;
    case 'scoreCorrection':
      handleScoreCorrection(w, w.current, event);
      break;
    case 'lineupCorrection':
      handleLineupCorrection(w, event);
      break;
    case 'setEnd':
      finishSet(w, w.current, leader(w.current.score));
      break;
    default:
      assertNever(event);
  }

  checkCourtWarnings(w, event);
}

// ---------------------------------------------------------------------------
// Sets y partido
// ---------------------------------------------------------------------------

function startSet(w: Working, event: Extract<MatchEvent, { type: 'setStart' }>): void {
  if (w.finished) {
    diag(w, event, 'error', 'MATCH_FINISHED', 'El partido ya terminó; el set no se inicia.');
    return;
  }
  if (w.current !== null) {
    diag(
      w,
      event,
      'error',
      'SET_IN_PROGRESS',
      'El set actual no ha terminado; el nuevo set no se inicia.',
    );
    return;
  }
  const beach = w.match.modality === 'beach';
  if (beach && !isValidServingOrder(event.servingOrder)) {
    diag(
      w,
      event,
      'error',
      'INVALID_SERVING_ORDER',
      'El orden de saque debe tener 2 jugadores distintos.',
    );
    return;
  }
  if (!beach && !isValidLineup(event.lineup)) {
    diag(w, event, 'error', 'INVALID_LINEUP', 'La alineación debe tener 6 jugadores distintos.');
    return;
  }

  const set: SetState = {
    setNumber: w.sets.length + 1,
    score: { us: 0, them: 0 },
    winner: null,
    finished: false,
    subsUsed: 0,
    timeoutsUsed: { us: 0, them: 0 },
  };
  w.sets.push(set);
  w.current = set;
  w.servingSide = event.firstServe;
  if (isValidServingOrder(event.servingOrder) && beach) {
    w.servingOrder = event.servingOrder;
    w.lineup = null;
    w.setterId = null;
    w.rotation = null;
    // docs/01 §5: si sacamos, empieza el primero del orden; si saca el rival, el primero sacará al ganar.
    w.server = event.firstServe === 'us' ? event.servingOrder[0] : null;
    w.nextServerIndex = event.firstServe === 'us' ? 1 : 0;
  } else if (isValidLineup(event.lineup)) {
    w.lineup = event.lineup;
    w.setterId = event.setterId ?? null;
    w.rotation = rotationOf(event.lineup, w.setterId);
  }
  w.liberoOnCourt = null;
  w.openRally = null;
  w.ralliesInSet = 0;
  w.possession = null;
  w.possessionsInRally = 0;
  w.setterMissingWarned = false;
  w.liberoServingWarned = false;
  syncServer(w);
  checkCourtWarnings(w, event);
}

function leader(score: Record<Side, number>): Side | null {
  if (score.us === score.them) return null;
  return score.us > score.them ? 'us' : 'them';
}

function finishSet(w: Working, set: SetState, winner: Side | null): void {
  set.finished = true;
  set.winner = winner;
  w.current = null;
  w.openRally = null;
  w.possession = null;
  if (winner === null) return;
  w.setsWon[winner] += 1;
  if (w.setsWon[winner] >= setsToWin(w.match)) {
    w.finished = true;
    w.winner = winner;
  }
}

function checkSetEnd(w: Working, set: SetState): void {
  const winner = isSetOver(set.score, setTarget(w.match, set.setNumber));
  if (winner !== null) finishSet(w, set, winner);
}

// ---------------------------------------------------------------------------
// Rallies, acciones y puntos
// ---------------------------------------------------------------------------

/** Abre un rally nuevo si no hay uno abierto, con los datos del momento en que empieza. */
function ensureOpenRally(w: Working): Rally {
  if (w.openRally !== null) return w.openRally;
  const set = currentSetOrThrow(w);
  w.ralliesInSet += 1;
  const rally: Rally = {
    setNumber: set.setNumber,
    index: w.ralliesInSet,
    servingSide: servingSideOrThrow(w),
    server: w.server,
    rotation: w.rotation,
    winner: null,
    pointType: null,
    scoreAfter: null,
    endedBy: null,
    actionIds: [],
  };
  w.rallies.push(rally);
  w.openRally = rally;
  w.possession = null;
  w.possessionsInRally = 0;
  return rally;
}

function handleAction(w: Working, event: ActionEvent): void {
  if (!ALLOWED_EVALS[event.skill].includes(event.evaluation)) {
    diag(w, event, 'error', 'INVALID_EVALUATION', 'Evaluación no permitida para este fundamento.');
    return;
  }
  if (event.kind !== undefined && !KINDS_BY_SKILL[event.skill].includes(event.kind)) {
    diag(w, event, 'error', 'INVALID_KIND', 'Tipo no permitido para este fundamento.');
    return;
  }

  const rally = ensureOpenRally(w);
  const set = currentSetOrThrow(w);

  if (event.skill === 'S' && event.playerId !== null) {
    if (w.servingSide !== 'us' || event.playerId !== w.server) {
      diag(w, event, 'warning', 'WRONG_SERVER', 'Saque de un jugador que no es el sacador.');
    }
  }

  // Posesión y fase de ataque (docs/01 §9).
  if (w.possession === null || POSSESSION_OPENERS.has(event.skill)) {
    const startsWithReception = event.skill === 'R';
    w.possession = {
      index: w.possessionsInRally,
      startsWithReception,
      receptionEval: startsWithReception ? event.evaluation : null,
    };
    w.possessionsInRally += 1;
  }
  let phase: EnrichedAction['phase'] = null;
  let receptionEvalBefore: Evaluation | null = null;
  if (event.skill === 'A') {
    const isK1 =
      w.possession.startsWithReception ||
      (w.possession.index === 0 && rally.servingSide === 'them');
    phase = isK1 ? 'K1' : 'K2';
    receptionEvalBefore = isK1 ? w.possession.receptionEval : null;
  }

  const enriched: EnrichedAction = {
    event,
    setNumber: rally.setNumber,
    rallyIndex: rally.index,
    servingSide: rally.servingSide,
    server: rally.server,
    rotation: rally.rotation,
    scoreBefore: { ...set.score },
    pointTo: pointFor(event),
    phase,
    receptionEvalBefore,
  };
  w.actions.push(enriched);
  rally.actionIds.push(event.id);

  if (enriched.pointTo !== null) awardPoint(w, event);
}

/** docs/01 §5: otorgar un punto y cerrar el rally abierto. */
function awardPoint(w: Working, event: MatchEvent): void {
  const winner = pointFor(event);
  const pointType: PointType | null = pointTypeFor(event);
  const rally = w.openRally;
  const set = w.current;
  if (winner === null || pointType === null || rally === null || set === null) {
    throw new Error('awardPoint sin punto o sin rally abierto');
  }

  set.score[winner] += 1;
  rally.winner = winner;
  rally.pointType = pointType;
  rally.scoreAfter = { ...set.score };
  rally.endedBy = event.id;
  w.openRally = null;
  w.possession = null;

  if (winner !== w.servingSide) {
    if (winner === 'us') gainServe(w, event);
    w.servingSide = winner;
    syncServer(w);
  }
  checkSetEnd(w, set);
  if (w.match.modality === 'beach' && !set.finished) {
    const decisive = set.setNumber === setsToWin(w.match) * 2 - 1;
    for (const notice of beachPointNotices(set.score, decisive)) {
      diag(w, event, 'info', notice, BEACH_NOTICE_MESSAGES[notice]);
    }
  }
}

const BEACH_NOTICE_MESSAGES: Record<BeachNotice, string> = {
  SWITCH_SIDES: 'Cambio de cancha.',
  TECHNICAL_TIMEOUT: 'Tiempo técnico.',
};

/** Piso: rotar al ganar el saque (el líbero que llega a P4 sale solo). Playa: siguiente sacador. */
function gainServe(w: Working, event: MatchEvent): void {
  if (w.servingOrder !== null && w.nextServerIndex !== null) {
    w.server = w.servingOrder[w.nextServerIndex];
    w.nextServerIndex = w.nextServerIndex === 0 ? 1 : 0;
    return;
  }
  const lineup = lineupOrThrow(w);
  let next = rotate(lineup);
  const libero = w.liberoOnCourt;
  if (libero !== null && next[LIBERO_AUTO_OUT_INDEX] === libero.liberoId) {
    next = replaceAt(next, LIBERO_AUTO_OUT_INDEX, libero.replacedId);
    w.liberoOnCourt = null;
    diag(w, event, 'info', 'LIBERO_AUTO_OUT', 'El líbero llegó a P4 y salió automáticamente.');
  }
  w.lineup = next;
  w.rotation =
    rotationOf(next, w.setterId) ?? (w.rotation === null ? null : previousRotation(w.rotation));
}

/** Sacador = jugador en P1 cuando sacamos (playa: lo fija `gainServe`); `null` cuando saca el rival. */
function syncServer(w: Working): void {
  if (w.match.modality === 'beach') {
    if (w.servingSide !== 'us') w.server = null;
    return;
  }
  w.server = w.servingSide === 'us' && w.lineup !== null ? w.lineup[0] : null;
}

/** Recalcula la rotación tras un cambio de lineup (si el armador sigue en cancha). */
function syncRotationFromSetter(w: Working): void {
  const lineup = lineupOrThrow(w);
  const fromSetter = rotationOf(lineup, w.setterId);
  if (fromSetter !== null) w.rotation = fromSetter;
}

// ---------------------------------------------------------------------------
// Cambios, líbero, armador y correcciones (docs/01 §7)
// ---------------------------------------------------------------------------

function handleSubstitution(
  w: Working,
  event: Extract<MatchEvent, { type: 'substitution' }>,
): void {
  const lineup = lineupOrThrow(w);
  const set = currentSetOrThrow(w);
  const index = lineup.indexOf(event.outId);
  if (index === -1) {
    diag(
      w,
      event,
      'error',
      'PLAYER_NOT_ON_COURT',
      'El jugador que sale no está en cancha; el cambio se ignora.',
    );
    return;
  }
  if (lineup.includes(event.inId)) {
    diag(
      w,
      event,
      'error',
      'PLAYER_ALREADY_ON_COURT',
      'El jugador que entra ya está en cancha; el cambio se ignora.',
    );
    return;
  }

  w.lineup = replaceAt(lineup, index, event.inId);
  if (event.outId === w.setterId) w.setterId = event.inId;
  if (w.liberoOnCourt?.liberoId === event.outId) w.liberoOnCourt = null;
  set.subsUsed += 1;
  if (set.subsUsed > MAX_SUBS_PER_SET) {
    diag(
      w,
      event,
      'warning',
      'SUB_LIMIT_EXCEEDED',
      `Se superó el límite de ${MAX_SUBS_PER_SET} cambios en el set.`,
    );
  }
  syncRotationFromSetter(w);
  syncServer(w);
}

function handleLiberoIn(w: Working, event: Extract<MatchEvent, { type: 'liberoIn' }>): void {
  const lineup = lineupOrThrow(w);
  if (w.liberoOnCourt !== null || lineup.includes(event.liberoId)) {
    diag(
      w,
      event,
      'error',
      'LIBERO_ALREADY_ON_COURT',
      'Ya hay un líbero en cancha; el evento se ignora.',
    );
    return;
  }
  const index = lineup.indexOf(event.replacedId);
  if (index === -1) {
    diag(
      w,
      event,
      'error',
      'PLAYER_NOT_ON_COURT',
      'El jugador reemplazado no está en cancha; el evento se ignora.',
    );
    return;
  }
  if (isFrontRow(index)) {
    diag(w, event, 'warning', 'LIBERO_FRONT_ROW', 'El líbero reemplazó a un jugador delantero.');
  }
  w.lineup = replaceAt(lineup, index, event.liberoId);
  w.liberoOnCourt = { liberoId: event.liberoId, replacedId: event.replacedId };
  syncServer(w);
}

function handleLiberoOut(w: Working, event: Extract<MatchEvent, { type: 'liberoOut' }>): void {
  const lineup = lineupOrThrow(w);
  const libero = w.liberoOnCourt;
  const index = lineup.indexOf(event.liberoId);
  if (libero === null || libero.liberoId !== event.liberoId || index === -1) {
    diag(
      w,
      event,
      'error',
      'LIBERO_NOT_ON_COURT',
      'El líbero no está en cancha; el evento se ignora.',
    );
    return;
  }
  w.lineup = replaceAt(lineup, index, libero.replacedId);
  w.liberoOnCourt = null;
  syncRotationFromSetter(w);
  syncServer(w);
}

function handleSetterChange(
  w: Working,
  event: Extract<MatchEvent, { type: 'setterChange' }>,
): void {
  const lineup = lineupOrThrow(w);
  w.setterId = event.playerId;
  if (lineup.includes(event.playerId)) {
    syncRotationFromSetter(w);
    w.setterMissingWarned = false;
  } else {
    diag(w, event, 'warning', 'SETTER_NOT_ON_COURT', 'El armador indicado no está en cancha.');
    w.setterMissingWarned = true;
  }
}

function handleTimeout(
  w: Working,
  set: SetState,
  event: Extract<MatchEvent, { type: 'timeout' }>,
): void {
  set.timeoutsUsed[event.side] += 1;
  const max = MATCH_FORMATS[w.match.modality].maxTimeoutsPerSet;
  if (set.timeoutsUsed[event.side] > max) {
    diag(
      w,
      event,
      'warning',
      'TIMEOUT_LIMIT_EXCEEDED',
      `Se superó el límite de ${max} tiempos por set.`,
    );
  }
}

function handleScoreCorrection(
  w: Working,
  set: SetState,
  event: Extract<MatchEvent, { type: 'scoreCorrection' }>,
): void {
  const valid = (n: number) => Number.isInteger(n) && n >= 0;
  if (!valid(event.us) || !valid(event.them)) {
    diag(
      w,
      event,
      'error',
      'INVALID_SCORE',
      'El marcador corregido debe ser un entero no negativo.',
    );
    return;
  }
  set.score = { us: event.us, them: event.them };
  checkSetEnd(w, set);
}

function handleLineupCorrection(
  w: Working,
  event: Extract<MatchEvent, { type: 'lineupCorrection' }>,
): void {
  if (w.match.modality === 'beach') {
    handleBeachCorrection(w, event);
    return;
  }
  if (event.lineup !== undefined && !isValidLineup(event.lineup)) {
    diag(w, event, 'error', 'INVALID_LINEUP', 'La alineación debe tener 6 jugadores distintos.');
    return;
  }
  if (event.lineup !== undefined) {
    w.lineup = event.lineup;
    const libero = w.liberoOnCourt;
    if (libero !== null && !event.lineup.includes(libero.liberoId)) w.liberoOnCourt = null;
    syncRotationFromSetter(w);
  }
  if (event.servingSide !== undefined) w.servingSide = event.servingSide;
  syncServer(w);
}

/**
 * Playa: corrige el orden de saque y/o el lado al saque. Si pasamos a sacar, saca el siguiente del
 * orden; si ya sacábamos y el sacador sigue en la pareja, no cambia.
 */
function handleBeachCorrection(
  w: Working,
  event: Extract<MatchEvent, { type: 'lineupCorrection' }>,
): void {
  if (event.lineup !== undefined) {
    diag(
      w,
      event,
      'error',
      'INVALID_FOR_BEACH',
      'En playa no hay alineación de 6; el evento se ignora.',
    );
    return;
  }
  if (event.servingOrder !== undefined && !isValidServingOrder(event.servingOrder)) {
    diag(
      w,
      event,
      'error',
      'INVALID_SERVING_ORDER',
      'El orden de saque debe tener 2 jugadores distintos.',
    );
    return;
  }
  if (event.servingOrder !== undefined) w.servingOrder = event.servingOrder;
  if (event.servingSide !== undefined) w.servingSide = event.servingSide;
  const order = w.servingOrder;
  if (
    w.servingSide === 'us' &&
    order !== null &&
    (w.server === null || !order.includes(w.server))
  ) {
    gainServe(w, event);
  }
  syncServer(w);
}

// ---------------------------------------------------------------------------
// Avisos que dependen de la situación en cancha
// ---------------------------------------------------------------------------

/**
 * Emite una sola vez (al aparecer la situación) SETTER_NOT_ON_COURT y LIBERO_SERVING.
 * Se vuelven a emitir solo si la situación desaparece y aparece de nuevo.
 */
function checkCourtWarnings(w: Working, event: MatchEvent): void {
  const lineup = w.lineup;
  if (w.current === null || lineup === null) return;

  const setterMissing = w.setterId !== null && !lineup.includes(w.setterId);
  if (setterMissing && !w.setterMissingWarned) {
    diag(
      w,
      event,
      'warning',
      'SETTER_NOT_ON_COURT',
      'El armador rastreado no está en cancha; se sigue la última rotación conocida.',
    );
  }
  w.setterMissingWarned = setterMissing;

  const liberoServing =
    w.servingSide === 'us' && w.liberoOnCourt !== null && lineup[0] === w.liberoOnCourt.liberoId;
  if (liberoServing && !w.liberoServingWarned) {
    diag(w, event, 'warning', 'LIBERO_SERVING', 'El líbero está en P1 y sacamos.');
  }
  w.liberoServingWarned = liberoServing;
}

// ---------------------------------------------------------------------------
// Invariantes internas
// ---------------------------------------------------------------------------

function currentSetOrThrow(w: Working): SetState {
  if (w.current === null) throw new Error('Se esperaba un set en juego');
  return w.current;
}

function lineupOrThrow(w: Working): Lineup {
  if (w.lineup === null) throw new Error('Se esperaba una alineación');
  return w.lineup;
}

function servingSideOrThrow(w: Working): Side {
  if (w.servingSide === null) throw new Error('Se esperaba un lado al saque');
  return w.servingSide;
}
