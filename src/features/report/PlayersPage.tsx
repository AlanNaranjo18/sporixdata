import { EmptyState } from '@/components/EmptyState';
import { useMemo, useState } from 'react';
import { Notice } from '@/components/Notice';
import { PageTitle } from '@/components/PageTitle';
import { ROLE_LABELS } from '@/domain/constants';
import { EMPTY, formatEff, formatPct } from '@/domain/reports/format';
import { playerPerformance, type PlayerLine } from '@/domain/reports/playerStats';
import type { Match, MatchState, Player } from '@/domain/types';
import { useMatchStore } from '@/store/matchStore';
import { HelpTip } from './HelpTip';
import { ExportButtons, PrintHeader, Section } from './ReportControls';
import type { FormulaKey } from './formulas';
import { StatCards } from './StatCards';
import { StatIcon, type StatIconKey } from './statIcons';
import { teamName } from '@/features/scouting/labels';

const effClass = (v: number | null) =>
  v === null ? 'text-slate-400' : v > 0 ? 'text-green-700' : v < 0 ? 'text-red-700' : '';
const signed = (n: number) => (n > 0 ? `+${n}` : String(n));
const num = (n: number) => (n === 0 ? '0' : String(n));

interface Col {
  group: string;
  label: string;
  text: (l: PlayerLine) => string;
  /** Para colorear eficiencias y balance. */
  tone?: (l: PlayerLine) => number | null;
}

const COLS: Col[] = [
  { group: '', label: 'Puntos', text: (l) => num(l.points) },
  { group: '', label: 'Errores', text: (l) => num(l.errors) },
  { group: '', label: 'Balance', text: (l) => signed(l.balance), tone: (l) => l.balance },
  { group: 'Saque', label: 'Tot', text: (l) => num(l.serve.tot) },
  { group: 'Saque', label: 'Ace', text: (l) => num(l.serve.ace) },
  { group: 'Saque', label: 'Err', text: (l) => num(l.serve.err) },
  { group: 'Saque', label: 'Ef', text: (l) => formatEff(l.serve.eff), tone: (l) => l.serve.eff },
  { group: 'Recepción', label: 'Tot', text: (l) => num(l.reception.tot) },
  { group: 'Recepción', label: 'Pos %', text: (l) => formatPct(l.reception.pos) },
  { group: 'Recepción', label: 'Perf %', text: (l) => formatPct(l.reception.perf) },
  {
    group: 'Recepción',
    label: 'Ef',
    text: (l) => formatEff(l.reception.eff),
    tone: (l) => l.reception.eff,
  },
  { group: 'Ataque', label: 'Tot', text: (l) => num(l.attack.tot) },
  { group: 'Ataque', label: 'Pts', text: (l) => num(l.attack.pts) },
  { group: 'Ataque', label: 'Err', text: (l) => num(l.attack.err) },
  { group: 'Ataque', label: 'Bloq', text: (l) => num(l.attack.blocked) },
  { group: 'Ataque', label: 'Kill %', text: (l) => formatPct(l.attack.kill) },
  { group: 'Ataque', label: 'Ef', text: (l) => formatEff(l.attack.eff), tone: (l) => l.attack.eff },
  { group: 'Bloqueo', label: 'Pts', text: (l) => num(l.block.pts) },
  { group: 'Defensa', label: 'Tot', text: (l) => num(l.defense.tot) },
];

const GROUPS = COLS.reduce<{ group: string; span: number }[]>((acc, c) => {
  const last = acc[acc.length - 1];
  if (last && last.group === c.group) last.span++;
  else acc.push({ group: c.group, span: 1 });
  return acc;
}, []);

function Kpi({
  icon,
  label,
  value,
  sub,
  formula,
}: {
  icon: StatIconKey;
  label: string;
  value: string;
  sub: string;
  formula?: FormulaKey;
}) {
  return (
    <div className="rounded-2xl bg-white/10 px-4 py-3 ring-1 ring-white/10 print:bg-white print:ring-slate-300">
      <p className="flex items-center gap-1.5 text-xs font-semibold tracking-wider text-slate-300 uppercase print:text-slate-600">
        <StatIcon name={icon} className="size-4 text-brand-teal print:text-brand-blue" />
        {label}
        {formula && <HelpTip formula={formula} label={label} />}
      </p>
      <p className="font-display text-4xl font-bold tabular-nums">{value}</p>
      <p className="text-xs text-slate-300 print:text-slate-600">{sub}</p>
    </div>
  );
}

/** Tarjeta con los números del partido de un jugador. */
function PlayerHero({
  player,
  line,
  finished,
}: {
  player: Player;
  line: PlayerLine;
  finished: boolean;
}) {
  return (
    <section
      aria-label={`Resumen de #${player.number} ${player.name}`}
      className="relative overflow-hidden rounded-3xl bg-brand-navy p-5 text-white shadow-xl shadow-brand-navy/20 print:bg-white print:text-slate-900 print:shadow-none print:ring-1 print:ring-slate-300"
    >
      <div
        aria-hidden="true"
        className="absolute -top-12 -right-8 h-48 w-24 rotate-[35deg] rounded-full brand-gradient opacity-40 blur-2xl print:hidden"
      />
      <div className="relative flex flex-wrap items-center gap-5">
        <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-full brand-gradient font-display text-4xl font-bold shadow-lg shadow-black/30 short:h-14 short:w-14 short:text-2xl">
          {player.number}
        </div>
        <div className="mr-auto">
          <p className="font-display text-3xl font-bold uppercase">{player.name}</p>
          <p className="text-sm text-slate-300 print:text-slate-600">
            {ROLE_LABELS[player.role]} · {finished ? 'Partido terminado' : 'Partido en curso'}
          </p>
        </div>
        <div className="grid w-full grid-cols-2 gap-3 sm:grid-cols-5 lg:w-auto">
          <Kpi
            icon="points"
            label="Puntos"
            value={String(line.points)}
            sub={`${line.errors} errores`}
            formula="points"
          />
          <Kpi
            icon="balance"
            label="Balance"
            value={signed(line.balance)}
            sub="Puntos − errores"
            formula="balance"
          />
          <Kpi
            icon="attack"
            label="Ataque"
            value={formatPct(line.attack.kill)}
            sub={`Kill · Ef ${formatEff(line.attack.eff)}`}
            formula="kill"
          />
          <Kpi
            icon="reception"
            label="Recepción"
            value={formatPct(line.reception.pos)}
            sub={`Positiva · ${line.reception.tot} rec.`}
            formula="recPos"
          />
          <Kpi
            icon="serve"
            label="Saque"
            value={formatEff(line.serve.eff)}
            sub={`Ef · ${line.serve.ace} aces`}
            formula="serveEff"
          />
        </div>
      </div>
    </section>
  );
}

/** Barras de puntos y errores por set. */
function SetBars({ rows }: { rows: { setNumber: number; line: PlayerLine }[] }) {
  const max = Math.max(1, ...rows.map((r) => Math.max(r.line.points, r.line.errors)));
  return (
    <ul className="flex flex-col gap-3">
      {rows.map(({ setNumber, line }) => (
        <li key={setNumber} className="grid grid-cols-[3.5rem_1fr] items-center gap-2 text-sm">
          <span className="font-semibold text-brand-ink">Set {setNumber}</span>
          <div className="flex flex-col gap-1">
            <div className="flex items-center gap-2">
              <div className="h-3 flex-1 rounded-full bg-slate-100">
                <div
                  className="h-3 rounded-full brand-gradient"
                  style={{ width: `${(line.points / max) * 100}%` }}
                />
              </div>
              <span className="w-16 text-right tabular-nums">{line.points} pts</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="h-3 flex-1 rounded-full bg-slate-100">
                <div
                  className="h-3 rounded-full bg-red-400"
                  style={{ width: `${(line.errors / max) * 100}%` }}
                />
              </div>
              <span className="w-16 text-right text-red-700 tabular-nums">{line.errors} err</span>
            </div>
          </div>
        </li>
      ))}
    </ul>
  );
}

function SetsTable({
  rows,
  total,
  scores,
}: {
  rows: { setNumber: number; line: PlayerLine }[];
  total: PlayerLine;
  scores: Map<number, string>;
}) {
  const cells = (l: PlayerLine) =>
    COLS.map((c, i) => (
      <td
        key={i}
        className={`px-1.5 py-1.5 text-center tabular-nums ${c.tone ? effClass(c.tone(l)) : ''}`}
      >
        {c.text(l) || EMPTY}
      </td>
    ));
  return (
    <>
      <div className="xl:hidden print:hidden">
        <StatCards
          cols={COLS}
          items={[
            ...rows.map(({ setNumber, line }) => ({
              key: String(setNumber),
              title: (
                <>
                  Set {setNumber}
                  <span className="ml-2 text-xs font-normal text-slate-500">
                    {scores.get(setNumber)}
                  </span>
                </>
              ),
              line,
            })),
            { key: 'match', title: 'Partido', line: total, total: true },
          ]}
        />
      </div>
      <div className="hidden xl:block print:block">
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
              <th className="px-2 py-1 text-left">Set</th>
              {COLS.map((c, i) => (
                <th key={i} className="px-1 py-1 whitespace-nowrap">
                  {c.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map(({ setNumber, line }) => (
              <tr key={setNumber} className="border-b border-slate-100">
                <th scope="row" className="px-2 py-1.5 text-left font-medium whitespace-nowrap">
                  Set {setNumber}
                  <span className="ml-2 text-xs text-slate-500">{scores.get(setNumber)}</span>
                </th>
                {cells(line)}
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr className="bg-brand-sky/10 font-bold">
              <th scope="row" className="px-2 py-1.5 text-left">
                Partido
              </th>
              {cells(total)}
            </tr>
          </tfoot>
        </table>
      </div>
    </>
  );
}

/** Rendimiento completo de un jugador: tarjeta, barras por set y tabla por set + partido. */
export function PlayerPerformanceView({ state, player }: { state: MatchState; player: Player }) {
  const perf = useMemo(() => playerPerformance(state, player.id), [state, player.id]);
  const scores = useMemo(() => {
    const m = new Map<number, string>();
    for (const s of state.sets) m.set(s.setNumber, `${s.score.us}–${s.score.them}`);
    if (state.currentSet) {
      m.set(
        state.currentSet.setNumber,
        `${state.currentSet.score.us}–${state.currentSet.score.them}`,
      );
    }
    return m;
  }, [state]);
  return (
    <div className="flex flex-col gap-4 print:gap-2">
      <PlayerHero player={player} line={perf.match} finished={state.finished} />
      <div className="grid grid-cols-[minmax(0,1fr)] gap-4 lg:grid-cols-[18rem_minmax(0,1fr)] print:grid-cols-[10rem_1fr] print:gap-2">
        <Section title="Puntos y errores por set">
          {perf.bySet.length === 0 ? (
            <p className="text-sm text-slate-500">Todavía no empezó ningún set.</p>
          ) : (
            <SetBars rows={perf.bySet} />
          )}
        </Section>
        <Section title={`Por set y en el partido · ${player.name}`}>
          <SetsTable rows={perf.bySet} total={perf.match} scores={scores} />
        </Section>
      </div>
    </div>
  );
}

/** Jugadores ordenados: primero los que tienen más puntos en el partido. */
function rankedPlayers(match: Match, state: MatchState): Player[] {
  const points = new Map<string, number>();
  for (const p of match.players) points.set(p.id, playerPerformance(state, p.id).match.points);
  return [...match.players].sort(
    (a, b) => (points.get(b.id) ?? 0) - (points.get(a.id) ?? 0) || a.number - b.number,
  );
}

function Players({ match, state }: { match: Match; state: MatchState }) {
  const ranked = useMemo(() => rankedPlayers(match, state), [match, state]);
  const byNumber = useMemo(
    () => [...match.players].sort((a, b) => a.number - b.number),
    [match.players],
  );
  const [chosen, setChosen] = useState<string | null>(null);
  const player = match.players.find((p) => p.id === chosen) ?? ranked[0];

  return (
    <div className="mx-auto flex max-w-7xl flex-col gap-4 print:gap-2">
      <PrintHeader
        match={match}
        title="Rendimiento por jugador"
        filters={player ? `#${player.number} ${player.name}` : ''}
      />
      <div className="flex flex-wrap items-center gap-3 print:hidden">
        <div className="mr-auto">
          <PageTitle>Jugadores</PageTitle>
          <p className="-mt-3 text-slate-600">
            Rendimiento por set y en el partido · {teamName(match)} vs {match.opponentName}
          </p>
        </div>
        <ExportButtons />
      </div>
      <div
        role="group"
        aria-label="Elegir jugador"
        className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 print:hidden"
      >
        {byNumber.map((p) => {
          const active = p.id === player?.id;
          return (
            <button
              key={p.id}
              type="button"
              aria-pressed={active}
              onClick={() => setChosen(p.id)}
              className={`flex min-h-14 w-full min-w-0 items-center gap-2.5 rounded-xl border p-2 text-left transition ${
                active
                  ? 'border-transparent brand-gradient text-white shadow-md shadow-brand-blue/30'
                  : 'border-slate-200 bg-white text-brand-ink hover:border-brand-sky'
              }`}
            >
              <span
                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-base font-extrabold tabular-nums ${
                  active ? 'bg-white/20' : 'bg-brand-mist'
                }`}
              >
                {p.number}
              </span>
              <span className="flex min-w-0 flex-col leading-tight">
                <span className="truncate font-semibold">{p.name}</span>
                <span className={`truncate text-xs ${active ? 'text-white/80' : 'text-slate-500'}`}>
                  {ROLE_LABELS[p.role]}
                </span>
              </span>
            </button>
          );
        })}
      </div>
      {player ? (
        <PlayerPerformanceView state={state} player={player} />
      ) : (
        <Notice tone="info">El partido no tiene jugadores.</Notice>
      )}
    </div>
  );
}

/** Apartado "Jugadores": rendimiento de cada jugador por set y en el partido. */
export function PlayersPage() {
  const match = useMatchStore((s) => s.match);
  const state = useMatchStore((s) => s.state);
  if (match === null || state === null) {
    return (
      <>
        <PageTitle>Jugadores</PageTitle>
        <EmptyState
          text="No hay un partido en curso."
          hint="Crea un partido nuevo o continúa el guardado desde el inicio."
          home
        />
      </>
    );
  }
  return <Players match={match} state={state} />;
}
