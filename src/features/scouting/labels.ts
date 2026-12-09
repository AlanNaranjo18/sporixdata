import { EVALUATION_LABELS, KIND_LABELS, SKILL_LABELS } from '@/domain/constants';
import type { ParsedCommand } from '@/domain/codeParser';
import type { Match, MatchEvent, MatchState, PointType, Side } from '@/domain/types';

export const POINT_TYPE_LABELS: Record<PointType, string> = {
  ace: 'ace',
  attack: 'ataque',
  block: 'bloqueo',
  serve: 'saque',
  opponentError: 'error rival',
  ourError: 'error nuestro',
  other: 'otro',
};

export const HOW_LABELS: Record<'attack' | 'serve' | 'block' | 'other', string> = {
  attack: 'ataque',
  serve: 'saque',
  block: 'bloqueo',
  other: 'otro',
};

export const SIDE_LABELS: Record<Side, string> = { us: 'Nosotros', them: 'Rival' };

/** "#4 Dani", o "Desconocido" para `null` / id que no está en el partido. */
/** Nombre de nuestro equipo; "Nosotros" si no se escribió (o el partido es de antes del campo). */
export function teamName(match: Pick<Match, 'teamName'>): string {
  const name = match.teamName?.trim() ?? '';
  return name === '' ? 'Nosotros' : name;
}

export function playerName(match: Match, id: string | null): string {
  if (id === null) return 'Desconocido';
  const p = match.players.find((x) => x.id === id);
  return p ? `#${p.number} ${p.name}` : 'Desconocido';
}

export function playerNumber(match: Match, id: string | null): string {
  if (id === null) return '?';
  const p = match.players.find((x) => x.id === id);
  return p ? `#${p.number}` : '?';
}

/** Texto corto de un evento para el panel de eventos. */
export function describeEvent(event: MatchEvent, match: Match): string {
  switch (event.type) {
    case 'action':
      return `${playerNumber(match, event.playerId)} ${SKILL_LABELS[event.skill]}`;
    case 'opponentPoint':
      return `Punto rival · ${HOW_LABELS[event.how]}`;
    case 'opponentError':
      return 'Error rival';
    case 'substitution':
      return `Cambio: ${playerNumber(match, event.outId)} → ${playerNumber(match, event.inId)}`;
    case 'liberoIn':
      return `Líbero ${playerNumber(match, event.liberoId)} por ${playerNumber(match, event.replacedId)}`;
    case 'liberoOut':
      return `Sale el líbero ${playerNumber(match, event.liberoId)}`;
    case 'setterChange':
      return `Armador: ${playerName(match, event.playerId)}`;
    case 'timeout':
      return `Tiempo ${SIDE_LABELS[event.side].toLowerCase()}`;
    case 'scoreCorrection':
      return `Marcador corregido: ${event.us}–${event.them}`;
    case 'lineupCorrection':
      return 'Alineación corregida';
    case 'setStart':
      return `Inicio del set ${event.setNumber}`;
    case 'setEnd':
      return 'Set cerrado a mano';
  }
}

/** Vista previa en lenguaje natural del código rápido: "#12 · Ataque · Punto · zona 4 → 8". */
export function describeCommand(command: ParsedCommand, match: Match): string {
  switch (command.type) {
    case 'opponentError':
      return 'Error del rival';
    case 'opponentPoint':
      return `Punto rival · ${HOW_LABELS[command.how]}`;
    case 'undo':
      return 'Deshacer';
    case 'action': {
      const parts = [playerNumber(match, command.playerId), SKILL_LABELS[command.skill]];
      if (command.kind) parts.push(KIND_LABELS[command.skill][command.kind] ?? command.kind);
      parts.push(EVALUATION_LABELS[command.skill][command.evaluation] ?? command.evaluation);
      if (command.startZone !== undefined) {
        parts.push(
          command.endZone !== undefined
            ? `zona ${command.startZone} → ${command.endZone}`
            : `zona ${command.startZone}`,
        );
      }
      return parts.join(' · ');
    }
  }
}

/** "Último punto: Rival · bloqueo" (siempre visible para evitar dobles puntos). */
export function lastPointText(state: MatchState, match: Match): string | null {
  for (let i = state.rallies.length - 1; i >= 0; i--) {
    const rally = state.rallies[i];
    if (rally?.winner && rally.pointType) {
      const side = rally.winner === 'us' ? teamName(match) : 'Rival';
      const ended = match.events.find((e) => e.id === rally.endedBy);
      const who =
        ended?.type === 'action' && rally.winner === 'us'
          ? ` (${playerNumber(match, ended.playerId)})`
          : '';
      return `${side}: ${POINT_TYPE_LABELS[rally.pointType]}${who}`;
    }
  }
  return null;
}

/** Índice del último `setStart` (para mostrar solo los eventos del set actual). */
export function currentSetStartIndex(events: MatchEvent[]): number {
  for (let i = events.length - 1; i >= 0; i--) {
    if (events[i]?.type === 'setStart') return i;
  }
  return 0;
}
