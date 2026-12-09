import { lazy, Suspense, useMemo, useState } from 'react';
import { ButtonLink } from '@/components/Button';
import { Notice } from '@/components/Notice';
import { PageTitle } from '@/components/PageTitle';
import { ROUTES } from '@/app/routes';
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

// Recharts pesa: la gráfica se carga solo al abrir Estadísticas.
const ScoreChart = lazy(() => import('./ScoreChart').then((m) => ({ default: m.ScoreChart })));
import type { FormulaKey } from './formulas';

const effClass = (v: number | null) =>
  v === null ? 'text-slate-400' : v > 0 ? 'text-green-700' : v < 0 ? 'text-red-700' : '';
const signed = (n: number) => (n > 0 ? `+${n}` : String(n));
const wonOf = (w: WonOf) => `${w.won}/${w.tot} (${formatPct(ratio(w.won, w.tot))})`;

const ROTATION_OPTIONS = [1, 2, 3, 4, 5, 6].map((r) => ({ value: r, label: `P${r}` }));

function Card({
  title,
  value,
  sub,
  formula,
  tone = 'blue',
}: {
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
      <p className="flex items-center font-semibold text-slate-700">
        {title}
        <HelpTip formula={formula} label={title} />
      </p>
      <p
        className={`text-4xl font-bold tabular-nums print:text-2xl ${tones[tone]}`}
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
    <div className="overflow-x-auto">
      <table className="w-full text-sm print:text-[10px]">
        <thead>
          <tr className="text-xs text-slate-500">
            <th />
            {GROUPS.map((g, i) => (
              <th key={i} colSpan={g.span} className="border-b border-slate-200 px-1 font-semibold">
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
                  {sort?.key === c.key ? (sort.desc ? ' ▼' : ' ▲') : ''}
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
  );
}

function AttackTable({ rows }: { rows: { label: string; line: AttackLine }[] }) {
  return (
    <table className="w-full text-sm">
      <thead>
        <tr className="bg-slate-50 text-xs">
          {['', 'Tot', 'Pts', 'Err', 'Bloq', 'Kill %', 'Ef'].map((h) => (
            <th key={h} className="px-2 py-1 text-center first:text-left">
              {h}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map(({ label, line }) => (
          <tr key={label} className="border-b border-slate-100 text-center tabular-nums">
            <th scope="row" className="px-2 py-1.5 text-left font-medium">
              {label}
            </th>
            <td>{line.tot}</td>
            <td>{line.pts}</td>
            <td>{line.err}</td>
            <td>{line.blocked}</td>
            <td>{formatPct(line.kill)}</td>
            <td className={effClass(line.eff)}>{formatEff(line.eff)}</td>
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
  const qualities: ReceptionQuality[] = ['good', 'regular', 'bad'];
  if (data.reception.none.tot > 0) qualities.push('none');

  return (
    <div className="mx-auto flex max-w-7xl flex-col gap-4 print:gap-2">
      <PrintHeader match={match} title="Estadísticas" filters={filterText} />
      {!embedded && (
        <div className="flex flex-wrap items-center gap-3 print:hidden">
          <div className="mr-auto">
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
          title="Recepción"
          value={formatPct(total.reception.pos)}
          sub={`Positiva · ${total.reception.tot} recepciones`}
          formula="recPos"
          tone="teal"
        />
        <Card
          title="Ataque"
          value={formatEff(total.attack.eff)}
          sub={`Eficiencia · ${total.attack.tot} ataques`}
          formula="attackEff"
        />
        <Card
          title="Saque"
          value={formatEff(total.serve.eff)}
          sub={`Eficiencia · ${total.serve.tot} saques`}
          formula="serveEff"
          tone="slate"
        />
        <Card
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
              <tr className="bg-slate-50 text-xs">
                <th className="px-2 py-1 text-left">Set</th>
                <th className="px-2 py-1">{teamName(match)}</th>
                <th className="px-2 py-1">{match.opponentName}</th>
              </tr>
            </thead>
            <tbody>
              {sets.map((s) => (
                <tr
                  key={s.setNumber}
                  className="border-b border-slate-100 text-center tabular-nums"
                >
                  <th scope="row" className="px-2 py-1.5 text-left font-medium">
                    Set {s.setNumber}
                    {s.winner === null ? ' (en juego)' : ''}
                  </th>
                  <td className={s.winner === 'us' ? 'font-bold' : ''}>{s.us}</td>
                  <td className={s.winner === 'them' ? 'font-bold' : ''}>{s.them}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <dl className="mt-3 grid grid-cols-2 gap-2 text-sm">
            <div>
              <dt className="flex items-center text-slate-500">
                Sideout
                <HelpTip formula="sideout" label="Sideout" />
              </dt>
              <dd className="font-bold tabular-nums" data-testid="sideout">
                {wonOf(data.sb.sideout)}
              </dd>
            </div>
            <div>
              <dt className="flex items-center text-slate-500">
                Break point
                <HelpTip formula="break" label="Break point" />
              </dt>
              <dd className="font-bold tabular-nums" data-testid="break">
                {wonOf(data.sb.break)}
              </dd>
            </div>
          </dl>
        </Section>

        <Section
          title="Origen de los puntos"
          help={<HelpTip formula="origin" label="Origen de los puntos" />}
        >
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-slate-50 text-xs">
                <th className="px-2 py-1 text-left">Tipo</th>
                <th className="px-2 py-1">{teamName(match)}</th>
                <th className="px-2 py-1">{match.opponentName}</th>
              </tr>
            </thead>
            <tbody>
              {ORIGIN_ORDER.filter(
                (t) => data.origin.us[t] !== undefined || data.origin.them[t] !== undefined,
              ).map((t) => (
                <tr key={t} className="border-b border-slate-100 text-center tabular-nums">
                  <th
                    scope="row"
                    className="px-2 py-1.5 text-left font-medium first-letter:uppercase"
                  >
                    {POINT_TYPE_LABELS[t]}
                  </th>
                  <td>{data.origin.us[t] ?? 0}</td>
                  <td>{data.origin.them[t] ?? 0}</td>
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
                  <tr className="bg-slate-50 text-xs">
                    <th className="px-2 py-1 text-left">Sacador</th>
                    <th className="px-2 py-1">
                      Break
                      <HelpTip formula="break" label="Break por sacador" />
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {data.sb.byServer.map((r) => (
                    <tr
                      key={r.server ?? 'unknown'}
                      className="border-b border-slate-100 text-center tabular-nums"
                    >
                      <th scope="row" className="px-2 py-1.5 text-left font-medium">
                        {playerName(match, r.server)}
                      </th>
                      <td>{wonOf(r)}</td>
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
                  <tr className="bg-slate-50 text-xs">
                    <th className="px-2 py-1 text-left">Rot.</th>
                    <th className="px-2 py-1">Sideout</th>
                    <th className="px-2 py-1">Break</th>
                  </tr>
                </thead>
                <tbody>
                  {data.sb.byRotation.map((r) => (
                    <tr
                      key={r.rotation}
                      className="border-b border-slate-100 text-center tabular-nums"
                    >
                      <th scope="row" className="px-2 py-1.5 text-left font-medium">
                        P{r.rotation}
                      </th>
                      <td>{wonOf(r.sideout)}</td>
                      <td>{wonOf(r.break)}</td>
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
        <div className="grid gap-4 md:grid-cols-2 print:grid-cols-2">
          {chartSets.map((s) => (
            <figure key={s.setNumber}>
              <figcaption className="text-sm font-semibold text-slate-600">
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
        <Notice tone="info">No hay un partido en curso.</Notice>
        <ButtonLink to={ROUTES.home}>Ir al inicio</ButtonLink>
      </>
    );
  }
  return <Report match={match} state={state} />;
}
