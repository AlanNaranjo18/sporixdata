import type { Match, MatchState, Rally, Side } from '@/domain/types';

/** Columnas de docs/02 §5. */
export const CSV_COLUMNS = [
  'fecha',
  'rival',
  'modalidad',
  'set',
  'rally',
  'marcador_nuestro_antes',
  'marcador_rival_antes',
  'saca',
  'numero',
  'jugador',
  'fundamento',
  'tipo',
  'evaluacion',
  'zona_inicio',
  'zona_fin',
  'fase',
  'recepcion_previa',
  'rotacion',
  'sacador',
  'punto_para',
  'hora',
] as const;

const SIDE: Record<Side, string> = { us: 'nosotros', them: 'rival' };
const HOW: Record<'attack' | 'serve' | 'block' | 'other', string> = {
  attack: 'ataque',
  serve: 'saque',
  block: 'bloqueo',
  other: 'otro',
};

/** Marca de orden de bytes UTF-8, para que Excel en español lea los acentos. */
export const BOM = String.fromCharCode(0xfeff);

type Cell = string | number | null | undefined;

/** Escapa un campo para `;` (comillas si hace falta) y usa coma decimal. */
export function csvCell(value: Cell): string {
  if (value === null || value === undefined) return '';
  const text = typeof value === 'number' ? String(value).replace('.', ',') : value;
  return /[;"\r\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
}

const pad = (n: number) => String(n).padStart(2, '0');
/** Hora local `HH:MM:SS` del registro. */
export function localTime(iso: string): string {
  const d = new Date(iso);
  return Number.isNaN(d.getTime())
    ? ''
    : `${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
}

/**
 * CSV del partido: UTF-8 con BOM, separador `;`, una fila por acción y una por cada punto o error
 * del rival (`PUNTO_RIVAL` / `ERROR_RIVAL`), en orden cronológico.
 */
export function buildCsv(match: Match, state: MatchState): string {
  const players = new Map(match.players.map((p) => [p.id, p]));
  const actions = new Map(state.actions.map((a) => [a.event.id, a]));
  const ralliesByEnd = new Map<string, Rally>();
  for (const r of state.rallies) if (r.endedBy !== null) ralliesByEnd.set(r.endedBy, r);
  const number = (id: string | null) => (id === null ? null : (players.get(id)?.number ?? null));
  const base = [match.date, match.opponentName, match.modality === 'indoor' ? 'piso' : 'playa'];

  const rows: Cell[][] = [];
  for (const event of match.events) {
    if (event.type === 'action') {
      const a = actions.get(event.id);
      if (!a) continue;
      const p = event.playerId === null ? undefined : players.get(event.playerId);
      rows.push([
        ...base,
        a.setNumber,
        a.rallyIndex,
        a.scoreBefore.us,
        a.scoreBefore.them,
        SIDE[a.servingSide],
        p?.number,
        p ? p.name : 'Desconocido',
        event.skill,
        event.kind,
        event.evaluation,
        event.startZone,
        event.endZone,
        a.phase,
        a.receptionEvalBefore,
        a.rotation,
        number(a.server),
        a.pointTo === null ? null : SIDE[a.pointTo],
        localTime(event.ts),
      ]);
    } else if (event.type === 'opponentPoint' || event.type === 'opponentError') {
      const r = ralliesByEnd.get(event.id);
      if (!r?.scoreAfter || r.winner === null) continue;
      const before = {
        us: r.scoreAfter.us - (r.winner === 'us' ? 1 : 0),
        them: r.scoreAfter.them - (r.winner === 'them' ? 1 : 0),
      };
      rows.push([
        ...base,
        r.setNumber,
        r.index,
        before.us,
        before.them,
        SIDE[r.servingSide],
        null,
        null,
        event.type === 'opponentPoint' ? 'PUNTO_RIVAL' : 'ERROR_RIVAL',
        event.type === 'opponentPoint' ? HOW[event.how] : null,
        null,
        null,
        null,
        null,
        null,
        r.rotation,
        number(r.server),
        SIDE[r.winner],
        localTime(event.ts),
      ]);
    }
  }
  const lines = [CSV_COLUMNS.join(';'), ...rows.map((row) => row.map(csvCell).join(';'))];
  return `${BOM}${lines.join('\r\n')}\r\n`;
}

/** `sporixdata-2026-12-08-tigres.csv` */
export function csvFilename(match: Match): string {
  const slug = match.opponentName
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
  return `sporixdata-${match.date}${slug ? `-${slug}` : ''}.csv`;
}
