import { EmptyState } from '@/components/EmptyState';
import { ChevronDown, ChevronUp } from 'lucide-react';
import { lazy, Suspense, useMemo, useState } from 'react';
import { PageTitle } from '@/components/PageTitle';
import {
  attackByPhase,
  attackByReception,
  setterDistribution,
  type ReceptionQuality,
} from '@/domain/reports/attackStats';
import type { AttackLine } from '@/domain/reports/counts';
import { filterActions, filterRallies } from '@/domain/reports/filter';
import { EMPTY, formatEff, formatPct, ratio } from '@/domain/reports/format';
import { playerStats, type PlayerLine } from '@/domain/reports/playerStats';
import { progression } from '@/domain/reports/progression';
import { pointOrigin, scoreBySet, sideoutBreak, type WonOf } from '@/domain/reports/teamStats';
import type { Match, MatchState, PointType } from '@/domain/types';
import { useMatchStore } from '@/store/matchStore';
import { playerName, POINT_TYPE_LABELS, teamName } from '@/features/scouting/labels';
import { HelpTip } from './HelpTip';
import { ZoneBars } from './ZoneBars';
import { ExportButtons, FilterSelect, PrintHeader, Section } from './ReportControls';
import { setOptions } from './setOptions';
import { StatCards, type StatCol } from './StatCards';
import { StatIcon, type StatIconKey } from './statIcons';

// Recharts pesa: la gráfica se carga solo al abrir Estadísticas.
const ScoreChart = lazy(() => import('./ScoreChart').then((m) => ({ default: m.ScoreChart })));
import type { FormulaKey } from './formulas';

const effClass = (v: number | null) =>
  v === null ? 'text-slate-400' : v > 0 ? 'text-green-700' : v < 0 ? 'text-red-700' : '';
const signed = (n: number) => (n > 0 ? `+${n}` : String(n));
const wonOf = (w: WonOf) => `${w.won}/${w.tot} (${formatPct(ratio(w.won, w.tot))})`;

const ROTATION_OPTIONS = [1, 2, 3, 4, 5, 6].map((r) => ({ value: r, label: `P${r}` }));

/** Encabezado de las tablas cortas: pequeño, en mayúsculas y gris. */
const HEAD =
  'border-b border-slate-200 text-[11px] font-semibold tracking-wide text-slate-500 uppercase';
const ROW = 'border-b border-slate-100 text-center tabular-nums last:border-0';

const SCORE = 'inline-block min-w-9 rounded-lg px-2 py-0.5';
const WIN_US = `${SCORE} brand-gradient font-bold text-white`;
const WIN_THEM = `${SCORE} bg-red-500 font-bold text-white`;

/** Barra horizontal decorativa (el número va al lado, como texto). */
function Bar({
  share,
  tone = 'brand',
  align = 'left',
}: {
  share: number | null;
  tone?: 'brand' | 'red' | 'teal';
  align?: 'left' | 'right';
}) {
  const fill = { brand: 'brand-gradient', red: 'bg-red-400', teal: 'bg-brand-teal' }[tone];
  const width = share === null ? 0 : Math.max(0, Math.min(1, share));
  return (
    <span
      aria-hidden="true"
      className={`flex h-1.5 w-full overflow-hidden rounded-full bg-slate-100 ${
        align === 'right' ? 'justify-end' : ''
      }`}
    >
      {width > 0 && (
        <span className={`h-full rounded-full ${fill}`} style={{ width: `${width * 100}%` }} />
      )}
    </span>
  );
}

/** Celda "ganados/total (%)" con una barra fina debajo. */
function WonCell({ w }: { w: WonOf }) {
  return (
    <td className="px-2 py-1.5">
      <span className="block">{wonOf(w)}</span>
      <Bar share={ratio(w.won, w.tot)} />
    </td>
  );
}

function Card({
  icon,
  title,
  value,
  sub,
  formula,
  tone = 'blue',
}: {
  icon: StatIconKey;
  title: string;
  value: string;
  sub: string;
  formula: FormulaKey;
  tone?: 'blue' | 'teal' | 'slate' | 'red';
}) {
  const tones = {
    blue: 'text-brand-blue',
    teal: 'text-teal-600',
    slate: 'text-slate-700',
    red: 'text-red-600',
  };
  const bars = {
    blue: 'before:bg-brand-blue',
    teal: 'before:bg-brand-teal',
    slate: 'before:bg-slate-400',
    red: 'before:bg-red-500',
  };
  return (
    <div
      className={`card relative overflow-hidden p-4 pl-5 before:absolute before:inset-y-0 before:left-0 before:w-1.5 print:p-2 print:shadow-none ${bars[tone]}`}
    >
      <p className="flex items-center gap-2 font-semibold text-slate-700">
        <span
          className={`flex size-8 items-center justify-center rounded-lg bg-brand-mist ${tones[tone]}`}
        >
          <StatIcon name={icon} className="size-4.5" />
        </span>
        {title}
        <HelpTip formula={formula} label={title} />
      </p>
      <p
        className={`mt-1 font-display text-5xl font-bold tabular-nums print:text-2xl ${tones[tone]}`}
        data-testid={`card-${formula}`}
      >
        {value}
      </p>
      <p className="text-sm text-slate-500">{sub}</p>
    </div>
  );
}

interface Column {
  key: string;
  group: string;
  label: string;
  value: (l: PlayerLine) => number | null;
  text: (l: PlayerLine) => string;
  formula?: FormulaKey;
  eff?: boolean;
}

const n = (get: (l: PlayerLine) => number) => ({
  value: get,
  text: (l: PlayerLine) => String(get(l)),
});
const pct = (get: (l: PlayerLine) => number | null) => ({
  value: get,
  text: (l: PlayerLine) => formatPct(get(l)),
});
const eff = (get: (l: PlayerLine) => number | null) => ({
  value: get,
  text: (l: PlayerLine) => formatEff(get(l)),
  eff: true,
});

const COLUMNS: Column[] = [
  { key: 'sTot', group: 'Saque', label: 'Tot', ...n((l) => l.serve.tot) },
  { key: 'sErr', group: 'Saque', label: 'Err', ...n((l) => l.serve.err) },
  { key: 'sAce', group: 'Saque', label: 'Ace', ...n((l) => l.serve.ace) },
  { key: 'sEff', group: 'Saque', label: 'Ef', formula: 'serveEff', ...eff((l) => l.serve.eff) },
  { key: 'rTot', group: 'Recepción', label: 'Tot', ...n((l) => l.reception.tot) },
  { key: 'rErr', group: 'Recepción', label: 'Err', ...n((l) => l.reception.err) },
  {
    key: 'rPos',
    group: 'Recepción',
    label: 'Pos %',
    formula: 'recPos',
    ...pct((l) => l.reception.pos),
  },
  {
    key: 'rPerf',
    group: 'Recepción',
    label: 'Perf %',
    formula: 'recPerf',
    ...pct((l) => l.reception.perf),
  },
  { key: 'aTot', group: 'Ataque', label: 'Tot', ...n((l) => l.attack.tot) },
  { key: 'aErr', group: 'Ataque', label: 'Err', ...n((l) => l.attack.err) },
  { key: 'aBlk', group: 'Ataque', label: 'Bloq', ...n((l) => l.attack.blocked) },
  { key: 'aPts', group: 'Ataque', label: 'Pts', ...n((l) => l.attack.pts) },
  { key: 'aKill', group: 'Ataque', label: 'Kill %', formula: 'kill', ...pct((l) => l.attack.kill) },
  { key: 'aEff', group: 'Ataque', label: 'Ef', formula: 'attackEff', ...eff((l) => l.attack.eff) },
  { key: 'bPts', group: 'Bloqueo', label: 'Pts', formula: 'block', ...n((l) => l.block.pts) },
  { key: 'dTot', group: 'Defensa', label: 'Tot', ...n((l) => l.defense.tot) },
  { key: 'dFail', group: 'Defensa', label: 'Falladas', ...n((l) => l.defense.failed) },
  { key: 'pts', group: '', label: 'Puntos', formula: 'points', ...n((l) => l.points) },
  { key: 'err', group: '', label: 'Errores', formula: 'errors', ...n((l) => l.errors) },
  {
    key: 'bal',
    group: '',
    label: 'Balance',
    formula: 'balance',
    value: (l) => l.balance,
    text: (l) => signed(l.balance),
    eff: true,
  },
];

const CARD_COLS: StatCol[] = COLUMNS.map((c) => ({
  group: c.group,
  label: c.label,
  text: c.text,
  ...(c.eff ? { tone: c.value } : {}),
}));

const GROUPS = COLUMNS.reduce<{ group: string; span: number }[]>((acc, c) => {
  const last = acc[acc.length - 1];
  if (last && last.group === c.group) last.span++;
  else acc.push({ group: c.group, span: 1 });
  return acc;
}, []);

function PlayersTable({
  match,
  rows,
  total,
}: {
  match: Match;
  rows: PlayerLine[];
  total: PlayerLine;
}) {
  const [sort, setSort] = useState<{ key: string; desc: boolean } | null>(null);
  const sorted = useMemo(() => {
    const col = COLUMNS.find((c) => c.key === sort?.key);
    if (!col || !sort) return rows;
    const v = (l: PlayerLine) => col.value(l) ?? -Infinity;
    return [...rows].sort((a, b) => (sort.desc ? v(b) - v(a) : v(a) - v(b)));
  }, [rows, sort]);

  const toggle = (key: string) =>
    setSort((s) => (s?.key === key ? (s.desc ? { key, desc: false } : null) : { key, desc: true }));

  const cell = (c: Column, l: PlayerLine) => (
    <td
      key={c.key}
      className={`px-1.5 py-1.5 text-center tabular-nums ${c.eff ? effClass(c.value(l)) : ''}`}
    >
      {c.text(l)}
    </td>
  );

  return (
    <>
      <div className="flex flex-col gap-3 min-[1400px]:hidden print:hidden">
        <label className="flex items-center gap-2 text-sm text-slate-600">
          Ordenar por
          <select
            className="min-h-11 flex-1 rounded-lg border border-slate-300 bg-white px-2 sm:flex-none"
            value={sort?.key ?? ''}
            onChange={(e) =>
              setSort(e.target.value === '' ? null : { key: e.target.value, desc: true })
            }
          >
            <option value="">Plantilla</option>
            {COLUMNS.map((c) => (
              <option key={c.key} value={c.key}>
                {`${c.group} ${c.label}`.trim()}
              </option>
            ))}
          </select>
        </label>
        <StatCards
          collapsible
          cols={CARD_COLS}
          items={[
            ...sorted.map((l) => ({
              key: l.playerId ?? 'unknown',
              title: playerName(match, l.playerId),
              line: l,
            })),
            { key: 'team', title: 'Equipo', line: total, total: true },
          ]}
        />
      </div>
      <div className="hidden min-[1400px]:block print:block">
        <table className="w-full text-sm print:text-[10px]">
          <thead>
            <tr className="text-xs text-slate-500">
              <th />
              {GROUPS.map((g, i) => (
                <th
                  key={i}
                  colSpan={g.span}
                  className="border-b border-slate-200 px-1 font-semibold"
                >
                  {g.group}
                </th>
              ))}
            </tr>
            <tr className="bg-slate-50 text-xs">
              <th className="px-2 py-1 text-left">Jugador</th>
              {COLUMNS.map((c) => (
                <th
                  key={c.key}
                  className="px-1 py-1 whitespace-nowrap"
                  aria-sort={
                    sort?.key === c.key ? (sort.desc ? 'descending' : 'ascending') : undefined
                  }
                >
                  <button
                    type="button"
                    className="min-h-8 rounded px-1 hover:bg-slate-200 print:min-h-0"
                    onClick={() => toggle(c.key)}
                    aria-label={`Ordenar por ${c.group ? `${c.group} ` : ''}${c.label}`}
                  >
                    {c.label}
                    {sort?.key === c.key &&
                      (sort.desc ? (
                        <ChevronDown aria-hidden="true" className="ml-0.5 inline size-3.5" />
                      ) : (
                        <ChevronUp aria-hidden="true" className="ml-0.5 inline size-3.5" />
                      ))}
                  </button>
                  {c.formula && (
                    <HelpTip formula={c.formula} label={`${c.group} ${c.label}`.trim()} />
                  )}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {sorted.map((l) => (
              <tr key={l.playerId ?? 'unknown'} className="border-b border-slate-100">
                <th scope="row" className="px-2 py-1.5 text-left font-medium whitespace-nowrap">
                  {playerName(match, l.playerId)}
                </th>
                {COLUMNS.map((c) => cell(c, l))}
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr className="bg-slate-100 font-bold">
              <th scope="row" className="px-2 py-1.5 text-left">
                Equipo
              </th>
              {COLUMNS.map((c) => cell(c, total))}
            </tr>
          </tfoot>
        </table>
      </div>
    </>
  );
}

function AttackTable({ rows }: { rows: { label: string; line: AttackLine }[] }) {
  return (
    <table className="w-full text-sm">
      <thead>
        <tr className={HEAD}>
          {['', 'Tot', 'Pts', 'Err', 'Bloq', 'Kill %', 'Ef'].map((h) => (
            <th key={h} className="px-1.5 py-1.5 text-center whitespace-nowrap first:text-left">
              {h}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map(({ label, line }) => (
          <tr key={label} className={ROW}>
            <th scope="row" className="px-1.5 py-2 text-left font-medium">
              {label}
            </th>
            <td>{line.tot}</td>
            <td>{line.pts}</td>
            <td>{line.err}</td>
            <td>{line.blocked}</td>
            <td>{formatPct(line.kill)}</td>
            <td className={`font-semibold ${effClass(line.eff)}`}>{formatEff(line.eff)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

const QUALITY_LABELS: Record<ReceptionQuality, string> = {
  good: 'Recepción buena (# +)',
  regular: 'Recepción regular (!)',
  bad: 'Recepción mala (- /)',
  none: 'Sin recepción',
};

const ORIGIN_ORDER: PointType[] = [
  'ace',
  'attack',
  'block',
  'serve',
  'opponentError',
  'ourError',
  'other',
];

/** `fixedSet`: el reporte va dentro del PDF, con ese filtro de set y sin controles. */
export function Report({
  match,
  state,
  fixedSet,
}: {
  match: Match;
  state: MatchState;
  fixedSet?: number | null;
}) {
  const [chosenSet, setSetNumber] = useState<number | null>(null);
  const [chosenRotation, setRotation] = useState<number | null>(null);
  const embedded = fixedSet !== undefined;
  const setNumber = embedded ? fixedSet : chosenSet;
  const rotation = embedded ? null : chosenRotation;
  const indoor = match.modality === 'indoor';

  const data = useMemo(() => {
    const filter = { setNumber, rotation };
    const actions = filterActions(state.actions, filter);
    const rallies = filterRallies(state.rallies, filter);
    return {
      players: playerStats(actions, match.players),
      sb: sideoutBreak(rallies),
      origin: pointOrigin(rallies),
      phase: attackByPhase(actions),
      reception: attackByReception(actions),
      setter: setterDistribution(actions),
    };
  }, [state, match.players, setNumber, rotation]);

  const { total } = data.players;
  const sets = scoreBySet(state);
  const chartSets = sets.filter((s) => setNumber === null || s.setNumber === setNumber);
  const filterText = `${setNumber === null ? 'Todos los sets' : `Set ${setNumber}`}${
    rotation === null ? '' : ` · Rotación P${rotation}`
  }`;
  const originMax = Math.max(
    1,
    ...Object.values(data.origin.us),
    ...Object.values(data.origin.them),
  );
  const qualities: ReceptionQuality[] = ['good', 'regular', 'bad'];
  if (data.reception.none.tot > 0) qualities.push('none');

  return (
    <div className="mx-auto flex max-w-7xl flex-col gap-4 print:gap-2">
      <PrintHeader match={match} title="Estadísticas" filters={filterText} />
      {!embedded && (
        <div className="flex flex-wrap items-center gap-3 print:hidden">
          <div className="w-full sm:mr-auto sm:w-auto">
            <PageTitle>Estadísticas</PageTitle>
            <p className="-mt-3 text-slate-600">
              {teamName(match)} vs {match.opponentName} · {match.date}
            </p>
          </div>
          <FilterSelect
            label="Set"
            value={setNumber}
            options={setOptions(state)}
            onChange={setSetNumber}
          />
          {indoor && (
            <FilterSelect
              label="Rotación"
              allLabel="Todas"
              value={rotation}
              options={ROTATION_OPTIONS}
              onChange={setRotation}
            />
          )}
          <ExportButtons />
        </div>
      )}

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 print:grid-cols-4">
        <Card
          icon="reception"
          title="Recepción"
          value={formatPct(total.reception.pos)}
          sub={`Positiva · ${total.reception.tot} recepciones`}
          formula="recPos"
          tone="teal"
        />
        <Card
          icon="attack"
          title="Ataque"
          value={formatEff(total.attack.eff)}
          sub={`Eficiencia · ${total.attack.tot} ataques`}
          formula="attackEff"
        />
        <Card
          icon="serve"
          title="Saque"
          value={formatEff(total.serve.eff)}
          sub={`Eficiencia · ${total.serve.tot} saques`}
          formula="serveEff"
          tone="slate"
        />
        <Card
          icon="errors"
          title="Errores"
          value={String(total.errors)}
          sub={`Defensas falladas: ${total.defense.failed}`}
          formula="errors"
          tone="red"
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-3 print:grid-cols-3 print:gap-2">
        <Section title="Marcador por set">
          <table className="w-full text-sm">
            <thead>
              <tr className={HEAD}>
                <th className="px-2 py-1.5 text-left">Set</th>
                <th className="px-2 py-1.5">{teamName(match)}</th>
                <th className="px-2 py-1.5">{match.opponentName}</th>
              </tr>
            </thead>
            <tbody>
              {sets.map((s) => (
                <tr key={s.setNumber} className={ROW}>
                  <th scope="row" className="px-2 py-2 text-left font-medium">
                    Set {s.setNumber}
                    {s.winner === null ? ' (en juego)' : ''}
                  </th>
                  <td>
                    <span className={s.winner === 'us' ? WIN_US : SCORE}>{s.us}</span>
                  </td>
                  <td>
                    <span className={s.winner === 'them' ? WIN_THEM : SCORE}>{s.them}</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <dl className="mt-4 grid grid-cols-2 gap-3 text-sm">
            {(
              [
                ['Sideout', 'sideout', data.sb.sideout],
                ['Break point', 'break', data.sb.break],
              ] as const
            ).map(([label, key, w]) => (
              <div key={key} className="rounded-xl bg-brand-mist p-3">
                <dt className="flex items-center text-xs font-semibold tracking-wide text-slate-500 uppercase">
                  {label}
                  <HelpTip formula={key} label={label} />
                </dt>
                <dd className="mt-1 mb-2 font-bold text-brand-ink tabular-nums" data-testid={key}>
                  {wonOf(w)}
                </dd>
                <Bar share={ratio(w.won, w.tot)} tone={key === 'sideout' ? 'teal' : 'brand'} />
              </div>
            ))}
          </dl>
        </Section>

        <Section
          title="Origen de los puntos"
          help={<HelpTip formula="origin" label="Origen de los puntos" />}
        >
          <table className="w-full table-fixed text-sm">
            <thead>
              <tr className={HEAD}>
                <th className="w-[34%] px-2 py-1.5 text-left">Tipo</th>
                <th className="px-2 py-1.5 text-right">{teamName(match)}</th>
                <th className="px-2 py-1.5 text-left">{match.opponentName}</th>
              </tr>
            </thead>
            <tbody>
              {ORIGIN_ORDER.filter(
                (t) => data.origin.us[t] !== undefined || data.origin.them[t] !== undefined,
              ).map((t) => (
                <tr key={t} className={ROW}>
                  <th
                    scope="row"
                    className="px-2 py-1.5 text-left font-medium first-letter:uppercase"
                  >
                    {POINT_TYPE_LABELS[t]}
                  </th>
                  <td className="py-1.5 pr-2">
                    <span className="flex items-center gap-2">
                      <Bar share={(data.origin.us[t] ?? 0) / originMax} align="right" />
                      <span className="w-6 text-right">{data.origin.us[t] ?? 0}</span>
                    </span>
                  </td>
                  <td className="border-l border-slate-200 py-1.5 pl-2">
                    <span className="flex items-center gap-2">
                      <span className="w-6 text-left">{data.origin.them[t] ?? 0}</span>
                      <Bar share={(data.origin.them[t] ?? 0) / originMax} tone="red" />
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Section>

        {!indoor && (
          <Section title="Sacadores">
            {data.sb.byServer.length === 0 ? (
              <p className="text-sm text-slate-500">{EMPTY}</p>
            ) : (
              <table className="w-full text-sm">
                <thead>
                  <tr className={HEAD}>
                    <th className="px-2 py-1.5 text-left">Sacador</th>
                    <th className="px-2 py-1.5">
                      Break
                      <HelpTip formula="break" label="Break por sacador" />
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {data.sb.byServer.map((r) => (
                    <tr key={r.server ?? 'unknown'} className={ROW}>
                      <th scope="row" className="px-2 py-1.5 text-left font-medium">
                        {playerName(match, r.server)}
                      </th>
                      <WonCell w={r} />
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </Section>
        )}
        {indoor && (
          <Section title="Rotaciones">
            {data.sb.byRotation.length === 0 ? (
              <p className="text-sm text-slate-500">{EMPTY}</p>
            ) : (
              <table className="w-full text-sm">
                <thead>
                  <tr className={HEAD}>
                    <th className="px-2 py-1.5 text-left">Rot.</th>
                    <th className="px-2 py-1.5">Sideout</th>
                    <th className="px-2 py-1.5">Break</th>
                  </tr>
                </thead>
                <tbody>
                  {data.sb.byRotation.map((r) => (
                    <tr key={r.rotation} className={ROW}>
                      <th scope="row" className="px-2 py-1.5 text-left font-medium">
                        P{r.rotation}
                      </th>
                      <WonCell w={r.sideout} />
                      <WonCell w={r.break} />
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </Section>
        )}
      </div>

      <Section title="Jugadores">
        {data.players.rows.length === 0 ? (
          <p className="text-sm text-slate-500">Todavía no hay acciones registradas.</p>
        ) : (
          <PlayersTable match={match} rows={data.players.rows} total={total} />
        )}
      </Section>

      <div className="grid gap-4 lg:grid-cols-3 print:grid-cols-3 print:gap-2">
        <Section title="Ataque por fase" help={<HelpTip formula="phase" label="Ataque por fase" />}>
          <AttackTable
            rows={[
              { label: 'K1 (sideout)', line: data.phase.K1 },
              { label: 'K2 (transición)', line: data.phase.K2 },
            ]}
          />
        </Section>
        <Section
          title="Ataque K1 según la recepción"
          help={<HelpTip formula="reception" label="Ataque según la recepción" />}
        >
          <AttackTable
            rows={qualities.map((q) => ({ label: QUALITY_LABELS[q], line: data.reception[q] }))}
          />
        </Section>
        <Section
          title="Distribución del armador"
          help={<HelpTip formula="setter" label="Distribución del armador" />}
        >
          <ZoneBars zones={data.setter.all} />
        </Section>
      </div>

      <Section
        title="Evolución del marcador"
        help={<HelpTip formula="progression" label="Evolución" />}
      >
        <div
          className={`grid gap-4 md:grid-cols-2 print:grid-cols-2 ${
            chartSets.length >= 3 ? 'xl:grid-cols-3' : ''
          }`}
        >
          {chartSets.map((s) => (
            <figure key={s.setNumber} className="rounded-xl bg-brand-mist/60 p-3">
              <figcaption className="mb-1 text-sm font-semibold text-brand-ink">
                Set {s.setNumber}: {s.us}–{s.them}
              </figcaption>
              <Suspense fallback={<div className="h-[200px]" aria-hidden="true" />}>
                <ScoreChart
                  points={progression(state.rallies, s.setNumber)}
                  team={teamName(match)}
                  opponent={match.opponentName}
                />
              </Suspense>
            </figure>
          ))}
        </div>
      </Section>
    </div>
  );
}

/** Pestaña Estadísticas (docs/03 §6). */
export function ReportPage() {
  const match = useMatchStore((s) => s.match);
  const state = useMatchStore((s) => s.state);
  if (match === null || state === null) {
    return (
      <>
        <PageTitle>Estadísticas</PageTitle>
        <EmptyState
          text="No hay un partido en curso."
          hint="Crea un partido nuevo o continúa el guardado desde el inicio."
          home
        />
      </>
    );
  }
  return <Report match={match} state={state} />;
}
