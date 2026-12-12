import type { jsPDF } from 'jspdf';
import { ROLE_LABELS } from '@/domain/constants';
import { attackByPhase, attackByReception, setterDistribution } from '@/domain/reports/attackStats';
import type { ReceptionQuality, ZoneShare } from '@/domain/reports/attackStats';
import type { AttackLine } from '@/domain/reports/counts';
import { filterActions, filterRallies } from '@/domain/reports/filter';
import { EMPTY, formatEff, formatPct, ratio } from '@/domain/reports/format';
import { rivalAttacks, zoneMap } from '@/domain/reports/maps';
import { playerPerformance, playerStats, type PlayerLine } from '@/domain/reports/playerStats';
import { progression, type ScorePoint } from '@/domain/reports/progression';
import { pointOrigin, scoreBySet, sideoutBreak, type WonOf } from '@/domain/reports/teamStats';
import type { Match, MatchState, Player, PointType, Zone } from '@/domain/types';
import { playerName, POINT_TYPE_LABELS, teamName } from '@/features/scouting/labels';
import { attackerLabel, MAP_COLORS, MAP_LABELS, type MapSkill } from '@/features/report/mapLabels';
import { COURT_IMAGE_RATIO, courtImage } from './courtImage';

export type PdfPart = 'stats' | 'attack' | 'serve' | 'rival' | 'players';

export interface PdfOptions {
  parts: readonly PdfPart[];
  /** `null` = todos los sets. */
  setNumber: number | null;
  /** Logo en `data:` (PNG). Sin logo, el encabezado lleva solo el nombre. */
  logo?: string | null;
}

// ── Página y colores (los del logo) ───────────────────────────────────────────
const W = 297;
const H = 210;
const M = 10;
const TOP = 25;
const NAVY = '#011428';
const INK = '#0a1f3a';
const BLUE = '#0b74de';
const SKY = '#0aa6dc';
const TEAL = '#10d9c4';
const RED = '#dc2626';
const GREEN = '#15803d';
const SLATE = '#64748b';
const LINE = '#dde6f0';
const MIST = '#eef4fb';

/**
 * Helvetica del PDF solo trae Latin-1: los caracteres de fuera (raya, menos, flecha…) se cambian
 * por equivalentes simples para que no salgan símbolos raros.
 */
/** Equivalentes Latin-1 de los caracteres que Helvetica no trae (por código Unicode). */
const PDF_REPLACEMENTS: Record<number, string> = {
  0x2012: '-',
  0x2013: '-',
  0x2014: '-',
  0x2015: '-',
  0x2212: '-',
  0x2192: '>',
  0x2018: "'",
  0x2019: "'",
  0x201c: '"',
  0x201d: '"',
  0x2026: '...',
  0x2009: ' ',
  0x202f: ' ',
};

export function pdfSafe(text: string): string {
  let out = '';
  for (const ch of text) {
    const code = ch.codePointAt(0) ?? 0;
    if (code <= 0xff) out += ch;
    else out += PDF_REPLACEMENTS[code] ?? '';
  }
  return out;
}

const wonOf = (w: WonOf) => `${w.won}/${w.tot} (${formatPct(ratio(w.won, w.tot))})`;
const signed = (n: number) => (n > 0 ? `+${n}` : String(n));
const effTone = (v: number | null) => (v === null ? SLATE : v > 0 ? GREEN : v < 0 ? RED : INK);

class Writer {
  constructor(
    readonly doc: jsPDF,
    readonly match: Match,
    readonly logo: string | null,
  ) {}

  text(
    value: string,
    x: number,
    y: number,
    opts: {
      size?: number;
      bold?: boolean;
      color?: string;
      align?: 'left' | 'center' | 'right';
      maxWidth?: number;
    } = {},
  ) {
    const { doc } = this;
    doc.setFont('helvetica', opts.bold ? 'bold' : 'normal');
    doc.setFontSize(opts.size ?? 9);
    doc.setTextColor(opts.color ?? INK);
    let s = pdfSafe(value);
    if (opts.maxWidth !== undefined) {
      while (s.length > 1 && doc.getTextWidth(s) > opts.maxWidth) s = s.slice(0, -2) + '.';
    }
    doc.text(s, x, y, { align: opts.align ?? 'left', baseline: 'middle' });
  }

  /** Encabezado azul marino con el logo, el título y los datos del partido. */
  header(title: string, detail: string) {
    const { doc, match } = this;
    doc.setFillColor(NAVY);
    doc.rect(0, 0, W, 18, 'F');
    // Línea con el degradado de la marca (azul → celeste → turquesa).
    const third = W / 3;
    [BLUE, SKY, TEAL].forEach((c, i) => {
      doc.setFillColor(c);
      doc.rect(i * third, 18, third + 0.2, 0.9, 'F');
    });
    let x = M;
    if (this.logo) {
      doc.addImage(this.logo, 'PNG', M, 3, 12, 12);
      x += 15;
    }
    this.text('Sporix', x, 9, { size: 14, bold: true, color: '#ffffff' });
    const sporixW = doc.getTextWidth('Sporix');
    this.text('Data', x + sporixW, 9, { size: 14, bold: true, color: TEAL });
    this.text(`${title} · ${teamName(match)} vs ${match.opponentName}`, 75, 7, {
      size: 12,
      bold: true,
      color: '#ffffff',
      maxWidth: W - 75 - M,
    });
    const comp = match.competition ? ` · ${match.competition}` : '';
    this.text(`${match.date}${comp} · ${detail}`, 75, 12.5, {
      size: 8.5,
      color: '#cbd5e1',
      maxWidth: W - 75 - M,
    });
  }

  page(title: string, detail: string, first: boolean) {
    if (!first) this.doc.addPage();
    this.header(title, detail);
  }

  /** Caja con título; devuelve la `y` donde empieza su contenido. */
  box(x: number, y: number, w: number, h: number, title: string): number {
    const { doc } = this;
    doc.setDrawColor(LINE);
    doc.setLineWidth(0.3);
    doc.setFillColor('#ffffff');
    doc.roundedRect(x, y, w, h, 2.5, 2.5, 'FD');
    doc.setFillColor(BLUE);
    doc.roundedRect(x + 3, y + 3.2, 1.2, 4.2, 0.6, 0.6, 'F');
    this.text(title, x + 6, y + 5.3, { size: 10, bold: true });
    return y + 10;
  }

  /** Tabla simple con grupos opcionales, filas alternadas y fila de totales. */
  table(opts: {
    x: number;
    y: number;
    w: number;
    columns: { label: string; weight?: number; align?: 'left' | 'center' }[];
    groups?: { label: string; span: number }[];
    rows: string[][];
    footer?: string[];
    tone?: (row: number, col: number, footer: boolean) => string | undefined;
    bold?: (row: number, col: number) => boolean;
    size?: number;
  }): number {
    const { doc } = this;
    const size = opts.size ?? 8;
    const rowH = size * 0.42 + 2.4;
    const total = opts.columns.reduce((s, c) => s + (c.weight ?? 1), 0);
    const widths = opts.columns.map((c) => (opts.w * (c.weight ?? 1)) / total);
    const xs = widths.map((_, i) => opts.x + widths.slice(0, i).reduce((s, v) => s + v, 0));
    let y = opts.y;
    const cell = (text: string, i: number, yy: number, o: { bold?: boolean; color?: string }) => {
      const col = opts.columns[i];
      const left = col?.align === 'left';
      const x = left ? (xs[i] ?? 0) + 1.5 : (xs[i] ?? 0) + (widths[i] ?? 0) / 2;
      this.text(text, x, yy + rowH / 2, {
        size,
        bold: o.bold ?? false,
        color: o.color ?? INK,
        align: left ? 'left' : 'center',
        maxWidth: (widths[i] ?? 10) - 2,
      });
    };
    if (opts.groups) {
      let i = 0;
      for (const g of opts.groups) {
        const gx = xs[i] ?? 0;
        const gw = widths.slice(i, i + g.span).reduce((s, v) => s + v, 0);
        if (g.label) {
          this.text(g.label, gx + gw / 2, y + rowH / 2, {
            size: size - 0.5,
            color: SLATE,
            bold: true,
            align: 'center',
            maxWidth: gw - 1,
          });
          doc.setDrawColor(LINE);
          doc.line(gx + 1, y + rowH - 0.3, gx + gw - 1, y + rowH - 0.3);
        }
        i += g.span;
      }
      y += rowH;
    }
    doc.setFillColor(MIST);
    doc.rect(opts.x, y, opts.w, rowH, 'F');
    opts.columns.forEach((c, i) => cell(c.label, i, y, { bold: true, color: INK }));
    y += rowH;
    opts.rows.forEach((row, r) => {
      if (r % 2 === 1) {
        doc.setFillColor('#f7fafd');
        doc.rect(opts.x, y, opts.w, rowH, 'F');
      }
      row.forEach((v, i) =>
        cell(v, i, y, {
          bold: (i === 0 && opts.columns[0]?.align === 'left') || (opts.bold?.(r, i) ?? false),
          color: opts.tone?.(r, i, false) ?? INK,
        }),
      );
      y += rowH;
    });
    if (opts.footer) {
      doc.setFillColor('#e1f3fb');
      doc.rect(opts.x, y, opts.w, rowH, 'F');
      opts.footer.forEach((v, i) =>
        cell(v, i, y, { bold: true, color: opts.tone?.(-1, i, true) ?? INK }),
      );
      y += rowH;
    }
    return y;
  }

  /** Barras horizontales con el % de cada zona (distribución del armador). */
  zoneBars(
    zones: ZoneShare[],
    x: number,
    y: number,
    w: number,
    label: (zone: Zone | null) => string = (z) => (z === null ? 'Sin zona' : `Zona ${z}`),
    empty = 'Sin ataques.',
  ): number {
    const { doc } = this;
    if (zones.length === 0) {
      this.text(empty, x, y + 3, { size: 8.5, color: SLATE });
      return y + 6;
    }
    for (const z of zones) {
      this.text(label(z.zone), x, y + 2, {
        size: 8.5,
        bold: true,
      });
      this.text(`${formatPct(z.share)} (${z.count})`, x + w, y + 2, {
        size: 8.5,
        bold: true,
        align: 'right',
      });
      doc.setFillColor('#e2e8f0');
      doc.roundedRect(x, y + 4.2, w, 2.4, 1.2, 1.2, 'F');
      doc.setFillColor(z.zone === null ? '#94a3b8' : SKY);
      if (z.share > 0) doc.roundedRect(x, y + 4.2, Math.max(2.4, w * z.share), 2.4, 1.2, 1.2, 'F');
      y += 10;
    }
    return y;
  }
}

// ── Estadísticas ──────────────────────────────────────────────────────────────

const ORIGIN_ORDER: PointType[] = [
  'ace',
  'attack',
  'block',
  'serve',
  'opponentError',
  'ourError',
  'other',
];
const QUALITY_LABELS: Record<ReceptionQuality, string> = {
  good: 'Buena (# +)',
  regular: 'Regular (!)',
  bad: 'Mala (- /)',
  none: 'Sin recepción',
};

const PLAYER_COLUMNS: {
  group: string;
  label: string;
  text: (l: PlayerLine) => string;
  tone?: (l: PlayerLine) => number | null;
}[] = [
  { group: 'Saque', label: 'Tot', text: (l) => String(l.serve.tot) },
  { group: 'Saque', label: 'Err', text: (l) => String(l.serve.err) },
  { group: 'Saque', label: 'Ace', text: (l) => String(l.serve.ace) },
  { group: 'Saque', label: 'Ef', text: (l) => formatEff(l.serve.eff), tone: (l) => l.serve.eff },
  { group: 'Recepción', label: 'Tot', text: (l) => String(l.reception.tot) },
  { group: 'Recepción', label: 'Err', text: (l) => String(l.reception.err) },
  { group: 'Recepción', label: 'Pos %', text: (l) => formatPct(l.reception.pos) },
  { group: 'Recepción', label: 'Perf %', text: (l) => formatPct(l.reception.perf) },
  {
    group: 'Recepción',
    label: 'Ef',
    text: (l) => formatEff(l.reception.eff),
    tone: (l) => l.reception.eff,
  },
  { group: 'Ataque', label: 'Tot', text: (l) => String(l.attack.tot) },
  { group: 'Ataque', label: 'Err', text: (l) => String(l.attack.err) },
  { group: 'Ataque', label: 'Bloq', text: (l) => String(l.attack.blocked) },
  { group: 'Ataque', label: 'Pts', text: (l) => String(l.attack.pts) },
  { group: 'Ataque', label: 'Kill %', text: (l) => formatPct(l.attack.kill) },
  { group: 'Ataque', label: 'Ef', text: (l) => formatEff(l.attack.eff), tone: (l) => l.attack.eff },
  { group: 'Bloq.', label: 'Pts', text: (l) => String(l.block.pts) },
  { group: 'Def.', label: 'Tot', text: (l) => String(l.defense.tot) },
  { group: 'Def.', label: 'Fall.', text: (l) => String(l.defense.failed) },
  { group: '', label: 'Puntos', text: (l) => String(l.points) },
  { group: '', label: 'Errores', text: (l) => String(l.errors) },
  { group: '', label: 'Balance', text: (l) => signed(l.balance), tone: (l) => l.balance },
];

/** Ancho relativo de una columna: las de texto largo y las de eficiencia (`-0,25`) más anchas. */
const weightOf = (label: string) =>
  label.length > 5 ? 1.7 : label === 'Ef' ? 1.45 : label.length > 3 ? 1.3 : 1;

function groupsOf(cols: { group: string }[], lead: number): { label: string; span: number }[] {
  const out: { label: string; span: number }[] = [{ label: '', span: lead }];
  for (const c of cols) {
    const last = out[out.length - 1];
    if (last && last.label === c.group && out.length > 1) last.span++;
    else out.push({ label: c.group, span: 1 });
  }
  return out;
}

function kpi(
  w: Writer,
  x: number,
  y: number,
  cw: number,
  title: string,
  value: string,
  sub: string,
  color: string,
) {
  const { doc } = w;
  doc.setDrawColor(LINE);
  doc.setLineWidth(0.3);
  doc.setFillColor('#ffffff');
  doc.roundedRect(x, y, cw, 22, 2.5, 2.5, 'FD');
  doc.setFillColor(color);
  doc.roundedRect(x, y, 1.6, 22, 0.8, 0.8, 'F');
  w.text(title, x + 5, y + 5, { size: 8.5, bold: true, color: SLATE });
  w.text(value, x + 5, y + 12.5, { size: 18, bold: true, color });
  w.text(sub, x + 5, y + 18.5, { size: 7.5, color: SLATE, maxWidth: cw - 7 });
}

function attackRows(rows: { label: string; line: AttackLine }[]): string[][] {
  return rows.map(({ label, line }) => [
    label,
    String(line.tot),
    String(line.pts),
    String(line.err),
    String(line.blocked),
    formatPct(line.kill),
    formatEff(line.eff),
  ]);
}
const ATTACK_COLUMNS = [
  { label: '', weight: 3.2, align: 'left' as const },
  { label: 'Tot' },
  { label: 'Pts' },
  { label: 'Err' },
  { label: 'Bloq' },
  { label: 'Kill %', weight: 1.3 },
  { label: 'Ef', weight: 1.2 },
];

function lineChart(
  w: Writer,
  x: number,
  y: number,
  cw: number,
  ch: number,
  points: ScorePoint[],
  opponent: string,
) {
  const { doc } = w;
  const max = Math.max(5, ...points.map((p) => Math.max(p.us, p.them)));
  const n = Math.max(1, points.length);
  const px = (i: number) => x + 8 + ((cw - 10) * i) / n;
  const py = (v: number) => y + ch - 6 - ((ch - 10) * v) / max;
  doc.setDrawColor('#e2e8f0');
  doc.setLineWidth(0.2);
  for (let v = 0; v <= max; v += 5) {
    doc.line(x + 8, py(v), x + cw - 2, py(v));
    w.text(String(v), x + 6.5, py(v), { size: 6.5, color: SLATE, align: 'right' });
  }
  const series = (key: 'us' | 'them', color: string) => {
    doc.setDrawColor(color);
    doc.setLineWidth(0.6);
    let prev: [number, number] = [px(0), py(0)];
    points.forEach((p, i) => {
      const next: [number, number] = [px(i + 1), py(p[key])];
      doc.line(prev[0], prev[1], next[0], prev[1]);
      doc.line(next[0], prev[1], next[0], next[1]);
      prev = next;
    });
  };
  series('them', RED);
  series('us', BLUE);
  doc.setFillColor(BLUE);
  doc.rect(x + 10, y + ch - 2.6, 4, 1.2, 'F');
  w.text(teamName(w.match), x + 15.5, y + ch - 2, { size: 7, color: SLATE, maxWidth: 60 });
  const ox = x + 15.5 + Math.min(60, w.doc.getTextWidth(pdfSafe(teamName(w.match)))) + 5;
  doc.setFillColor(RED);
  doc.rect(ox, y + ch - 2.6, 4, 1.2, 'F');
  w.text(opponent, ox + 5.5, y + ch - 2, { size: 7, color: SLATE, maxWidth: cw - (ox - x) - 8 });
}

function statsPages(w: Writer, state: MatchState, setNumber: number | null, first: boolean) {
  const { match } = w;
  const filter = { setNumber, rotation: null };
  const actions = filterActions(state.actions, filter);
  const rallies = filterRallies(state.rallies, filter);
  const players = playerStats(actions, match.players);
  const total = players.total;
  const sb = sideoutBreak(rallies);
  const origin = pointOrigin(rallies);
  const indoor = match.modality === 'indoor';
  const detail = setNumber === null ? 'Todos los sets' : `Set ${setNumber}`;

  w.page('Estadísticas', detail, first);
  const cw = (W - 2 * M - 3 * 4) / 4;
  kpi(
    w,
    M,
    TOP,
    cw,
    'Recepción',
    formatPct(total.reception.pos),
    `Positiva · ${total.reception.tot} recepciones`,
    '#0d9488',
  );
  kpi(
    w,
    M + (cw + 4),
    TOP,
    cw,
    'Ataque',
    formatEff(total.attack.eff),
    `Eficiencia · ${total.attack.tot} ataques`,
    BLUE,
  );
  kpi(
    w,
    M + 2 * (cw + 4),
    TOP,
    cw,
    'Saque',
    formatEff(total.serve.eff),
    `Eficiencia · ${total.serve.tot} saques`,
    '#334155',
  );
  kpi(
    w,
    M + 3 * (cw + 4),
    TOP,
    cw,
    'Errores',
    String(total.errors),
    `Defensas falladas: ${total.defense.failed}`,
    RED,
  );

  const y1 = TOP + 27;
  const bw = (W - 2 * M - 2 * 4) / 3;
  const bh = 74;
  // Marcador por set + sideout / break.
  let cy = w.box(M, y1, bw, bh, 'Marcador por set');
  const sets = scoreBySet(state).filter((s) => setNumber === null || s.setNumber === setNumber);
  cy = w.table({
    x: M + 3,
    y: cy,
    w: bw - 6,
    columns: [
      { label: 'Set', weight: 2, align: 'left' },
      { label: teamName(match), weight: 2 },
      { label: match.opponentName, weight: 2 },
    ],
    rows: sets.map((s) => [
      `Set ${s.setNumber}${s.winner === null ? ' (en juego)' : ''}`,
      String(s.us),
      String(s.them),
    ]),
    bold: (r, c) => {
      const s = sets[r];
      return (c === 1 && s?.winner === 'us') || (c === 2 && s?.winner === 'them');
    },
  });
  w.text('Sideout', M + 4, cy + 5, { size: 8, color: SLATE });
  w.text(wonOf(sb.sideout), M + 4, cy + 10, { size: 9.5, bold: true });
  w.text('Break point', M + 4 + bw / 2, cy + 5, { size: 8, color: SLATE });
  w.text(wonOf(sb.break), M + 4 + bw / 2, cy + 10, { size: 9.5, bold: true });

  // Origen de los puntos.
  cy = w.box(M + bw + 4, y1, bw, bh, 'Origen de los puntos');
  const types = ORIGIN_ORDER.filter(
    (t) => origin.us[t] !== undefined || origin.them[t] !== undefined,
  );
  w.table({
    x: M + bw + 7,
    y: cy,
    w: bw - 6,
    columns: [
      { label: 'Tipo', weight: 2, align: 'left' },
      { label: teamName(match), weight: 2 },
      { label: match.opponentName, weight: 2 },
    ],
    rows: types.map((t) => {
      const label = POINT_TYPE_LABELS[t];
      return [
        label.charAt(0).toUpperCase() + label.slice(1),
        String(origin.us[t] ?? 0),
        String(origin.them[t] ?? 0),
      ];
    }),
  });

  // Rotaciones (piso) o sacadores (playa).
  const x3 = M + 2 * (bw + 4);
  if (indoor) {
    cy = w.box(x3, y1, bw, bh, 'Rotaciones');
    if (sb.byRotation.length === 0) w.text(EMPTY, x3 + 4, cy + 3, { color: SLATE });
    else
      w.table({
        x: x3 + 3,
        y: cy,
        w: bw - 6,
        columns: [
          { label: 'Rot.', weight: 0.8, align: 'left' },
          { label: 'Sideout', weight: 2 },
          { label: 'Break', weight: 2 },
        ],
        rows: sb.byRotation.map((r) => [`P${r.rotation}`, wonOf(r.sideout), wonOf(r.break)]),
      });
  } else {
    cy = w.box(x3, y1, bw, bh, 'Sacadores');
    if (sb.byServer.length === 0) w.text(EMPTY, x3 + 4, cy + 3, { color: SLATE });
    else
      w.table({
        x: x3 + 3,
        y: cy,
        w: bw - 6,
        columns: [
          { label: 'Sacador', weight: 2, align: 'left' },
          { label: 'Break', weight: 1.6 },
        ],
        rows: sb.byServer.map((r) => [playerName(match, r.server), wonOf(r)]),
      });
  }

  // Ataque por fase, K1 según la recepción y distribución del armador.
  const phase = attackByPhase(actions);
  const reception = attackByReception(actions);
  const setter = setterDistribution(actions);
  const y2 = y1 + bh + 4;
  const bh2 = H - M - y2;
  cy = w.box(M, y2, bw, bh2, 'Ataque por fase');
  w.table({
    x: M + 3,
    y: cy,
    w: bw - 6,
    columns: ATTACK_COLUMNS,
    rows: attackRows([
      { label: 'K1 (sideout)', line: phase.K1 },
      { label: 'K2 (transición)', line: phase.K2 },
    ]),
    tone: (r, c) => (c === 6 ? effTone([phase.K1, phase.K2][r]?.eff ?? null) : undefined),
  });
  cy = w.box(M + bw + 4, y2, bw, bh2, 'Ataque K1 según la recepción');
  const qualities: ReceptionQuality[] = ['good', 'regular', 'bad'];
  if (reception.none.tot > 0) qualities.push('none');
  w.table({
    x: M + bw + 7,
    y: cy,
    w: bw - 6,
    columns: ATTACK_COLUMNS,
    rows: attackRows(qualities.map((q) => ({ label: QUALITY_LABELS[q], line: reception[q] }))),
    tone: (r, c) => {
      const q = qualities[r];
      return c === 6 && q ? effTone(reception[q].eff) : undefined;
    },
    size: 7.5,
  });
  cy = w.box(x3, y2, bw, bh2, 'Distribución del armador');
  w.zoneBars(setter.all.slice(0, 4), x3 + 4, cy, bw - 8);

  // Página 2: jugadores.
  w.page('Estadísticas · Jugadores', detail, false);
  const tableH = Math.min(H - M - TOP, 16 + (players.rows.length + 3) * 6.4);
  cy = w.box(M, TOP, W - 2 * M, tableH, 'Jugadores');
  if (players.rows.length === 0) {
    w.text('Todavía no hay acciones registradas.', M + 4, cy + 3, { color: SLATE });
  } else {
    const rows = players.rows;
    w.table({
      x: M + 3,
      y: cy,
      w: W - 2 * M - 6,
      columns: [
        { label: 'Jugador', weight: 4, align: 'left' },
        ...PLAYER_COLUMNS.map((c) => ({
          label: c.label,
          weight: weightOf(c.label),
        })),
      ],
      groups: groupsOf(PLAYER_COLUMNS, 1),
      rows: rows.map((l) => [
        playerName(match, l.playerId),
        ...PLAYER_COLUMNS.map((c) => c.text(l)),
      ]),
      footer: ['Equipo', ...PLAYER_COLUMNS.map((c) => c.text(total))],
      tone: (r, c, footer) => {
        const col = PLAYER_COLUMNS[c - 1];
        const line = footer ? total : rows[r];
        return col?.tone && line ? effTone(col.tone(line)) : undefined;
      },
      size: 9.5,
    });
  }

  // Evolución del marcador: hasta 6 gráficas por página.
  const charts = sets.filter((s) => progression(state.rallies, s.setNumber).length > 0);
  charts.forEach((s, i) => {
    if (i % 6 === 0) w.page('Evolución del marcador', detail, false);
    const k = i % 6;
    const gw = (W - 2 * M - 4) / 2;
    const gh = (H - TOP - M - 8) / 3;
    const gx = M + (k % 2) * (gw + 4);
    const gy = TOP + Math.floor(k / 2) * (gh + 4);
    const top = w.box(gx, gy, gw, gh, `Set ${s.setNumber}: ${s.us}-${s.them}`);
    lineChart(
      w,
      gx + 2,
      top - 1,
      gw - 4,
      gh - (top - gy) - 1,
      progression(state.rallies, s.setNumber),
      match.opponentName,
    );
  });
}

// ── Mapas ─────────────────────────────────────────────────────────────────────

function mapPage(
  w: Writer,
  state: MatchState,
  setNumber: number | null,
  skill: MapSkill,
  first: boolean,
) {
  const { match } = w;
  const actions = filterActions(state.actions, { setNumber, rotation: null });
  const rival = skill === 'rival' ? rivalAttacks(match, state, setNumber) : null;
  const map = rival?.map ?? zoneMap(actions, { skill: skill === 'S' ? 'S' : 'A', playerId: null });
  const label = MAP_LABELS[skill];
  w.page(
    'Mapas',
    `${setNumber === null ? 'Todos los sets' : `Set ${setNumber}`} · ${label}`,
    first,
  );
  const bw = 200;
  // Alto justo para la cancha y la línea de totales.
  const boxH = 10 + 4 + (bw - 8) / COURT_IMAGE_RATIO + 10;
  let cy = w.box(
    M,
    TOP,
    bw,
    boxH,
    rival ? 'Ataque rival: dónde nos hacen punto' : `${label}: destino y trayectorias`,
  );
  const heading = { size: 7.5, bold: true, color: SLATE, align: 'center' } as const;
  w.text(
    `${teamName(match).toUpperCase()} (${rival ? 'dónde cayó' : 'zona de inicio'})`,
    M + bw / 4,
    cy + 1,
    heading,
  );
  w.text(
    `${match.opponentName.toUpperCase()} (${rival ? 'desde dónde atacó' : 'zona de destino'})`,
    M + (3 * bw) / 4,
    cy + 1,
    heading,
  );
  const iw = bw - 8;
  const ih = iw / COURT_IMAGE_RATIO;
  const image = courtImage(map, MAP_COLORS[skill], rival !== null, match.modality);
  if (image) w.doc.addImage(image, 'PNG', M + 4, cy + 4, iw, ih);
  else {
    w.doc.setFillColor('#9fd6f5');
    w.doc.roundedRect(M + 4, cy + 4, iw, ih, 2, 2, 'F');
  }
  cy += 4 + ih + 5;
  const withZone = map.total - map.withoutZone;
  const trajectories = map.arrows.reduce((n, a) => n + a.count, 0);
  const noun = skill === 'S' ? 'saques' : skill === 'A' ? 'ataques' : 'ataques del rival con punto';
  w.text(
    `${map.total} ${noun} · ${withZone} con zona de ${rival ? 'caída' : 'destino'} · ${trajectories} con trayectoria completa`,
    M + 4,
    cy,
    { size: 8.5, color: SLATE },
  );
  const rx = M + bw + 4;
  const rw = W - M - rx;
  if (rival) {
    cy = w.box(rx, TOP, rw, boxH, 'Atacante del rival');
    w.zoneBars(rival.attackers, rx + 4, cy, rw - 8, attackerLabel, 'Sin ataques del rival.');
  } else {
    cy = w.box(rx, TOP, rw, boxH, 'Distribución del armador');
    w.zoneBars(setterDistribution(actions).all, rx + 4, cy, rw - 8);
  }
}

// ── Jugadores ─────────────────────────────────────────────────────────────────

const SET_COLUMNS: {
  group: string;
  label: string;
  text: (l: PlayerLine) => string;
  tone?: (l: PlayerLine) => number | null;
}[] = [
  { group: '', label: 'Puntos', text: (l) => String(l.points) },
  { group: '', label: 'Errores', text: (l) => String(l.errors) },
  { group: '', label: 'Balance', text: (l) => signed(l.balance), tone: (l) => l.balance },
  ...PLAYER_COLUMNS.filter(
    (c) => c.group !== '' && !(c.group === 'Def.' && c.label === 'Fall.'),
  ).filter((c) => !(c.group === 'Recepción' && c.label === 'Err')),
];

function playerPage(w: Writer, state: MatchState, player: Player, first: boolean) {
  const { doc } = w;
  const perf = playerPerformance(state, player.id);
  const line = perf.match;
  w.page('Rendimiento por jugador', `#${player.number} ${player.name}`, first);

  // Tarjeta azul marino con el número y los indicadores del partido.
  doc.setFillColor(NAVY);
  doc.roundedRect(M, TOP, W - 2 * M, 34, 4, 4, 'F');
  doc.setFillColor(BLUE);
  doc.circle(M + 17, TOP + 17, 11, 'F');
  doc.setFillColor(SKY);
  doc.circle(M + 17, TOP + 17, 8.5, 'F');
  w.text(String(player.number), M + 17, TOP + 17.4, {
    size: 18,
    bold: true,
    color: '#ffffff',
    align: 'center',
  });
  w.text(player.name, M + 33, TOP + 13, { size: 16, bold: true, color: '#ffffff', maxWidth: 80 });
  w.text(
    `${ROLE_LABELS[player.role]} · ${state.finished ? 'Partido terminado' : 'Partido en curso'}`,
    M + 33,
    TOP + 21,
    {
      size: 9,
      color: '#cbd5e1',
    },
  );
  const tiles: [string, string, string][] = [
    ['PUNTOS', String(line.points), `${line.errors} errores`],
    ['BALANCE', signed(line.balance), 'Puntos - errores'],
    ['ATAQUE', formatPct(line.attack.kill), `Kill · Ef ${formatEff(line.attack.eff)}`],
    ['RECEPCIÓN', formatPct(line.reception.pos), `Positiva · ${line.reception.tot} rec.`],
    ['SAQUE', formatEff(line.serve.eff), `Ef · ${line.serve.ace} aces`],
  ];
  const tw = 30;
  tiles.forEach(([label, value, sub], i) => {
    const tx = W - M - 4 - (tiles.length - i) * (tw + 3) + 3;
    doc.setFillColor('#14284a');
    doc.roundedRect(tx, TOP + 4, tw, 26, 2.5, 2.5, 'F');
    w.text(label, tx + 3, TOP + 9, { size: 6.5, bold: true, color: '#cbd5e1' });
    w.text(value, tx + 3, TOP + 17, { size: 15, bold: true, color: '#ffffff' });
    w.text(sub, tx + 3, TOP + 25, { size: 6.5, color: '#cbd5e1', maxWidth: tw - 4 });
  });

  // Barras de puntos y errores por set.
  const y = TOP + 38;
  const lw = 62;
  let cy = w.box(M, y, lw, H - M - y, 'Puntos y errores por set');
  const max = Math.max(1, ...perf.bySet.map((s) => Math.max(s.line.points, s.line.errors)));
  const barW = lw - 32;
  for (const s of perf.bySet) {
    w.text(`Set ${s.setNumber}`, M + 4, cy + 3.5, { size: 8.5, bold: true });
    doc.setFillColor('#e2e8f0');
    doc.roundedRect(M + 17, cy + 1.2, barW, 2.4, 1.2, 1.2, 'F');
    doc.roundedRect(M + 17, cy + 5.2, barW, 2.4, 1.2, 1.2, 'F');
    doc.setFillColor(SKY);
    if (s.line.points > 0)
      doc.roundedRect(M + 17, cy + 1.2, (barW * s.line.points) / max, 2.4, 1.2, 1.2, 'F');
    doc.setFillColor('#f87171');
    if (s.line.errors > 0)
      doc.roundedRect(M + 17, cy + 5.2, (barW * s.line.errors) / max, 2.4, 1.2, 1.2, 'F');
    w.text(`${s.line.points} pts`, M + lw - 3, cy + 2.4, { size: 7, align: 'right' });
    w.text(`${s.line.errors} err`, M + lw - 3, cy + 6.4, { size: 7, color: RED, align: 'right' });
    cy += 11;
  }

  // Tabla por set y partido.
  const tx = M + lw + 4;
  const twTable = W - M - tx;
  cy = w.box(tx, y, twTable, H - M - y, `Por set y en el partido · ${player.name}`);
  const scores = new Map<number, string>();
  for (const s of state.sets) scores.set(s.setNumber, `${s.score.us}-${s.score.them}`);
  if (state.currentSet)
    scores.set(
      state.currentSet.setNumber,
      `${state.currentSet.score.us}-${state.currentSet.score.them}`,
    );
  const rows = perf.bySet;
  w.table({
    x: tx + 3,
    y: cy,
    w: twTable - 6,
    columns: [
      { label: 'Set', weight: 2.6, align: 'left' },
      ...SET_COLUMNS.map((c) => ({
        label: c.label,
        weight: weightOf(c.label),
      })),
    ],
    groups: groupsOf(SET_COLUMNS, 1),
    rows: rows.map((s) => [
      `Set ${s.setNumber}  ${scores.get(s.setNumber) ?? ''}`,
      ...SET_COLUMNS.map((c) => c.text(s.line)),
    ]),
    footer: ['Partido', ...SET_COLUMNS.map((c) => c.text(line))],
    tone: (r, c, footer) => {
      const col = SET_COLUMNS[c - 1];
      const l = footer ? line : rows[r]?.line;
      return col?.tone && l ? effTone(col.tone(l)) : undefined;
    },
    size: 8.5,
  });
}

const PART_SKILL = { attack: 'A', serve: 'S', rival: 'rival' } as const;

const PART_LABELS: Record<PdfPart, string> = {
  stats: 'Estadísticas',
  attack: 'Mapa de ataque',
  serve: 'Mapa de saque',
  rival: 'Ataques del rival',
  players: 'Jugadores',
};

/** Portada: fondo azul marino con líneas de cancha, logo, equipos y resultado. */
function coverPage(w: Writer, state: MatchState, options: PdfOptions) {
  const { doc, match } = w;
  doc.setFillColor(NAVY);
  doc.rect(0, 0, W, H, 'F');

  // Cancha de fondo (líneas tenues).
  doc.setDrawColor('#12344f');
  doc.setLineWidth(0.8);
  const cx = W / 2;
  doc.rect(cx - 110, 38, 220, 110);
  doc.setLineWidth(1.4);
  doc.line(cx, 30, cx, 156);
  doc.setLineWidth(0.6);
  doc.setLineDashPattern([2.5, 2.5], 0);
  doc.line(cx - 36.7, 38, cx - 36.7, 148);
  doc.line(cx + 36.7, 38, cx + 36.7, 148);
  doc.setLineDashPattern([], 0);

  // Franja con el degradado de la marca.
  const third = W / 3;
  [BLUE, SKY, TEAL].forEach((c, i) => {
    doc.setFillColor(c);
    doc.rect(i * third, H - 3, third + 0.2, 3, 'F');
  });

  // Logo y nombre.
  let y = 30;
  if (w.logo) {
    doc.addImage(w.logo, 'PNG', cx - 13, 16, 26, 26);
    y = 52;
  }
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(26);
  const sporixW = doc.getTextWidth('Sporix');
  const total = sporixW + doc.getTextWidth('Data');
  w.text('Sporix', cx - total / 2, y, { size: 26, bold: true, color: '#ffffff' });
  w.text('Data', cx - total / 2 + sporixW, y, { size: 26, bold: true, color: TEAL });
  w.text('REPORTE DEL PARTIDO', cx, y + 9, { size: 10, color: '#94a3b8', align: 'center' });

  // Equipos y resultado en sets.
  const us = teamName(match);
  const them = match.opponentName;
  w.text(us, cx - 30, y + 38, {
    size: 20,
    bold: true,
    color: '#ffffff',
    align: 'right',
    maxWidth: 110,
  });
  w.text(them, cx + 30, y + 38, { size: 20, bold: true, color: '#ffffff', maxWidth: 110 });
  w.text(`${state.setsWon.us}`, cx - 12, y + 38, {
    size: 40,
    bold: true,
    color: TEAL,
    align: 'center',
  });
  w.text('-', cx, y + 38, { size: 28, bold: true, color: '#64748b', align: 'center' });
  w.text(`${state.setsWon.them}`, cx + 12, y + 38, {
    size: 40,
    bold: true,
    color: '#ffffff',
    align: 'center',
  });
  const sets = scoreBySet(state)
    .map((s) => `${s.us}-${s.them}`)
    .join('   ·   ');
  if (sets) w.text(sets, cx, y + 54, { size: 12, color: '#cbd5e1', align: 'center' });
  w.text(state.finished ? 'Partido terminado' : 'Partido en curso', cx, y + 62, {
    size: 9,
    color: '#94a3b8',
    align: 'center',
  });

  // Datos del partido y contenido.
  const comp = match.competition ? ` · ${match.competition}` : '';
  const modality = match.modality === 'indoor' ? 'Piso' : 'Playa';
  w.text(`${match.date}${comp} · ${modality}`, cx, H - 30, {
    size: 10,
    color: '#ffffff',
    align: 'center',
  });
  const filter = options.setNumber === null ? 'Todos los sets' : `Set ${options.setNumber}`;
  w.text(`${options.parts.map((p) => PART_LABELS[p]).join(' · ')} · ${filter}`, cx, H - 23, {
    size: 8.5,
    color: '#94a3b8',
    align: 'center',
    maxWidth: W - 2 * M,
  });
}

// ── Documento ─────────────────────────────────────────────────────────────────

/** Arma el PDF del reporte (A4 horizontal). Devuelve el documento de jsPDF. */
export async function buildReportDoc(
  match: Match,
  state: MatchState,
  options: PdfOptions,
): Promise<jsPDF> {
  const { jsPDF: JsPdf } = await import('jspdf');
  const doc = new JsPdf({ orientation: 'landscape', unit: 'mm', format: 'a4', compress: true });
  doc.setProperties({
    title: pdfSafe(`SporixData · ${teamName(match)} vs ${match.opponentName} · ${match.date}`),
    creator: 'SporixData',
  });
  const w = new Writer(doc, match, options.logo ?? null);
  coverPage(w, state, options);
  let first = false;
  for (const part of options.parts) {
    if (part === 'stats') statsPages(w, state, options.setNumber, first);
    else if (part === 'attack' || part === 'serve' || part === 'rival')
      mapPage(w, state, options.setNumber, PART_SKILL[part], first);
    else {
      const withActions = new Set(state.actions.map((a) => a.event.playerId));
      const players = [...match.players]
        .filter((p) => withActions.has(p.id))
        .sort((a, b) => a.number - b.number);
      for (const p of players) {
        playerPage(w, state, p, first);
        first = false;
      }
    }
    first = false;
  }
  // Pie de página: número de página.
  const pages = doc.getNumberOfPages();
  for (let i = 2; i <= pages; i++) {
    doc.setPage(i);
    w.text(`SporixData · ${match.date}`, M, H - 4, { size: 7, color: SLATE });
    w.text(`Página ${i} de ${pages}`, W - M, H - 4, { size: 7, color: SLATE, align: 'right' });
  }
  return doc;
}

/** El PDF como archivo. */
export async function buildReportPdf(
  match: Match,
  state: MatchState,
  options: PdfOptions,
): Promise<Blob> {
  const doc = await buildReportDoc(match, state, options);
  return doc.output('blob');
}
