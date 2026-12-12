import { EmptyState } from '@/components/EmptyState';
import {
  ArrowLeftRight,
  ChevronDown,
  Download,
  Info,
  OctagonX,
  Redo2,
  Timer,
  TriangleAlert,
  Undo2,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router';
import { ROUTES } from '@/app/routes';
import { useMediaQuery, SHORT_LANDSCAPE } from '@/lib/useMediaQuery';
import { Button, ButtonLink } from '@/components/Button';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { Notice } from '@/components/Notice';
import { PageTitle } from '@/components/PageTitle';
import { parseCode, type ParsedCommand } from '@/domain/codeParser';
import { suggestNext } from '@/domain/suggestions';
import type { Evaluation, Kind, Match, MatchEvent, MatchState, Skill, Zone } from '@/domain/types';
import { useWakeLock, vibrate } from '@/lib/wakeLock';
import { useMatchStore, type NewEvent } from '@/store/matchStore';
import { Court, type ZonePick } from './Court';
import { EventsPanel } from './EventsPanel';
import { EvaluationPad, SkillBar } from './SkillAndEvaluation';
import {
  EventEditor,
  LiberoDialog,
  BeachCorrectionDialog,
  LineupCorrectionDialog,
  ScoreCorrectionDialog,
  SetterDialog,
  SubstitutionDialog,
  TimeoutDialog,
} from './dialogs';
import { describeCommand, lastPointText, playerName, teamName } from './labels';

/** Selección del registro; vale solo para el número de eventos en que se hizo. */
interface Selection {
  eventCount: number;
  playerId: string | null;
  skill: Skill;
  kind: Kind | undefined;
}

type Dialog =
  | { type: 'edit'; event: MatchEvent }
  | { type: 'sub' | 'libero' | 'timeout' | 'setter' | 'score' | 'lineup' | 'endSet' }
  | null;

/**
 * Zonas pendientes del evento recién registrado (docs/03 §3, pasos 4 y 5). `rival`: ataque del rival
 * (desde la cancha rival hacia la nuestra); si no, saque o ataque nuestro.
 */
interface ZoneStep {
  eventId: string;
  step: 'start' | 'end';
  rival: boolean;
}

/** Nombres de los atacantes rivales en las zonas de la red (docs/01 §12). */
const RIVAL_ATTACKERS: Partial<Record<Zone, string>> = { 4: 'Punta', 3: 'Central', 2: 'Opuesto' };

/** Ignora los atajos de teclado cuando se escribe en otro campo (no en el código rápido). */
const isTypingElsewhere = (target: EventTarget | null) =>
  target instanceof HTMLElement &&
  target.id !== 'quick-code' &&
  (target.tagName === 'INPUT' || target.tagName === 'SELECT' || target.tagName === 'TEXTAREA');

function ScoreBar({ match, state }: { match: Match; state: MatchState }) {
  const set = state.currentSet ?? state.sets[state.sets.length - 1];
  const score = set?.score ?? { us: 0, them: 0 };
  const dot = (side: 'us' | 'them') =>
    state.servingSide === side && state.currentSet ? (
      <span
        className="inline-block h-3 w-3 rounded-full bg-amber-400"
        aria-label="saca"
        role="img"
      />
    ) : (
      <span className="inline-block h-3 w-3" aria-hidden="true" />
    );
  return (
    <div
      className="flex flex-wrap items-center gap-3 rounded-2xl bg-brand-navy px-4 py-2 text-white shadow-lg shadow-brand-navy/20 short:gap-x-2 short:gap-y-0.5 short:px-2 short:py-1"
      aria-label="Marcador"
    >
      <div className="flex items-center gap-2 font-display text-4xl font-bold tabular-nums short:text-3xl">
        <span className="font-sans text-sm font-semibold text-slate-300">
          {teamName(match).toUpperCase()}
        </span>
        {dot('us')}
        {/* La clave cambia con el punto: el número destella al ganarlo (docs/03). */}
        <span
          key={`us-${score.us}`}
          data-testid="score-us"
          className="rounded-lg px-1.5 motion-safe:animate-flash"
        >
          {score.us}
        </span>
        <span className="text-slate-500">–</span>
        <span
          key={`them-${score.them}`}
          data-testid="score-them"
          className="rounded-lg px-1.5 motion-safe:animate-flash"
        >
          {score.them}
        </span>
        {dot('them')}
        <span className="font-sans text-sm font-semibold text-slate-300">
          {match.opponentName.toUpperCase()}
        </span>
      </div>
      <div className="flex flex-wrap gap-1 text-sm short:text-xs">
        <span className="rounded-lg bg-white/10 px-3 py-1 font-semibold">
          SET {set?.setNumber ?? 1}
        </span>
        <span className="rounded-lg bg-white/10 px-3 py-1">
          Sets {state.setsWon.us}–{state.setsWon.them}
        </span>
        {match.modality === 'beach' && state.currentSet && state.servingSide === 'us' && (
          <span className="rounded-lg bg-white/10 px-3 py-1 font-semibold" data-testid="server">
            Saca {playerName(match, state.server)}
          </span>
        )}
        {state.rotation !== null && state.currentSet && (
          <span className="rounded-lg bg-white/10 px-3 py-1 font-semibold" data-testid="rotation">
            Rotación P{state.rotation}
          </span>
        )}
        {state.currentSet && (
          <span className="rounded-lg bg-white/10 px-3 py-1">
            T {state.currentSet.timeoutsUsed.us}|{state.currentSet.timeoutsUsed.them} · C{' '}
            {state.currentSet.subsUsed}
          </span>
        )}
      </div>
    </div>
  );
}

const MORE_ITEMS = [
  ['score', 'Corregir marcador'],
  ['lineup', 'Corregir alineación o saque'],
  ['setter', 'Cambiar armador'],
  ['endSet', 'Cerrar set'],
] as const;
const BEACH_MORE_ITEMS = [
  ['score', 'Corregir marcador'],
  ['lineup', 'Corregir orden de saque'],
  ['endSet', 'Cerrar set'],
] as const;

const BIG_NOTICES: Record<string, string> = {
  TECHNICAL_TIMEOUT: 'Tiempo técnico',
  SWITCH_SIDES: 'Cambio de cancha',
};

/** Playa (docs/03 §2): aviso grande de cambio de cancha o tiempo técnico; se cierra con un toque. */
function BigNotice({ match, state }: { match: Match; state: MatchState }) {
  const last = match.events[match.events.length - 1];
  const [dismissed, setDismissed] = useState<string | null>(null);
  if (!last || dismissed === last.id) return null;
  const texts = state.diagnostics
    .filter((d) => d.eventId === last.id && BIG_NOTICES[d.code] !== undefined)
    .map((d) => BIG_NOTICES[d.code]);
  if (texts.length === 0) return null;
  return (
    <button
      type="button"
      onClick={() => setDismissed(last.id)}
      className="fixed inset-0 z-40 flex flex-col items-center justify-center gap-3 bg-brand-navy/90 p-6 text-white"
      aria-label={`${texts.join(' y ')}. Toca para cerrar`}
    >
      {texts.map((t) => (
        <span key={t} className="text-5xl font-bold">
          {t}
        </span>
      ))}
      <span className="text-lg text-slate-300">
        {state.currentSet ? `${state.currentSet.score.us}–${state.currentSet.score.them} · ` : ''}
        Toca para cerrar
      </span>
    </button>
  );
}

function DiagnosticsBar({ match, state }: { match: Match; state: MatchState }) {
  const last = match.events[match.events.length - 1];
  if (!last) return null;
  const diags = state.diagnostics.filter((d) => d.eventId === last.id);
  if (diags.length === 0) return null;
  return (
    <div className="flex flex-col gap-1">
      {diags.map((d, i) =>
        d.severity === 'error' ? (
          <div
            key={i}
            role="alert"
            className="rounded-lg border-2 border-red-500 bg-red-50 px-3 py-2 font-semibold text-red-800"
          >
            <OctagonX aria-hidden="true" className="mr-1 inline size-5 align-[-4px]" />
            No se aplicó el último evento: {d.message}
          </div>
        ) : (
          <div
            key={i}
            role="status"
            className="rounded-lg bg-amber-50 px-3 py-1 text-sm text-amber-900"
          >
            {d.severity === 'warning' ? (
              <TriangleAlert aria-hidden="true" className="mr-1 inline size-4 align-[-3px]" />
            ) : (
              <Info aria-hidden="true" className="mr-1 inline size-4 align-[-3px]" />
            )}
            {d.message}
          </div>
        ),
      )}
    </div>
  );
}

function SetOverPanel({
  match,
  state,
  onUndo,
}: {
  match: Match;
  state: MatchState;
  onUndo: () => void;
}) {
  const last = state.sets[state.sets.length - 1];
  if (!last) return null;
  const winner =
    last.winner === 'us'
      ? teamName(match).toUpperCase()
      : last.winner === 'them'
        ? match.opponentName.toUpperCase()
        : null;
  const scoreText = `${last.score.us}–${last.score.them}`;
  return (
    <section className="flex flex-col items-start gap-4 card p-6">
      {state.finished ? (
        <>
          <h2 className="text-2xl font-bold">
            Partido terminado:{' '}
            {`gana ${state.winner === 'us' ? teamName(match).toUpperCase() : match.opponentName}`}{' '}
            {state.setsWon.us}–{state.setsWon.them}
          </h2>
          <div className="flex flex-wrap gap-3">
            <ButtonLink to={ROUTES.report}>Ver reporte</ButtonLink>
            <ButtonLink to={ROUTES.pdf} variant="secondary">
              <Download aria-hidden="true" className="size-5" />
              Descargar PDF
            </ButtonLink>
            <Button variant="secondary" onClick={onUndo}>
              Deshacer el último punto
            </Button>
          </div>
        </>
      ) : (
        <>
          <h2 className="text-2xl font-bold">
            {winner
              ? `Set ${last.setNumber} para ${winner} ${scoreText}`
              : `Set ${last.setNumber} cerrado ${scoreText}`}
          </h2>
          <div className="flex flex-wrap gap-3">
            <ButtonLink to={ROUTES.setStart}>Iniciar set {state.sets.length + 1}</ButtonLink>
            <ButtonLink to={ROUTES.report} variant="secondary">
              Ver estadísticas
            </ButtonLink>
            <Button variant="secondary" onClick={onUndo}>
              Deshacer el último punto
            </Button>
          </div>
        </>
      )}
    </section>
  );
}

function Recorder({ match, state }: { match: Match; state: MatchState }) {
  const addEvent = useMatchStore((s) => s.addEvent);
  const updateEvent = useMatchStore((s) => s.updateEvent);
  const removeEvent = useMatchStore((s) => s.removeEvent);
  const undo = useMatchStore((s) => s.undo);
  const redo = useMatchStore((s) => s.redo);
  const canRedo = useMatchStore((s) => s.redoStack.length > 0);

  const eventCount = match.events.length;
  const suggestion = suggestNext(state, match);
  const [stored, setStored] = useState<Selection | null>(null);
  const selection: Selection =
    stored !== null && stored.eventCount === eventCount
      ? stored
      : {
          eventCount,
          playerId: suggestion?.playerId ?? null,
          skill: suggestion?.skill ?? 'S',
          kind: undefined,
        };
  const select = (changes: Partial<Selection>) =>
    setStored({ ...selection, ...changes, eventCount });

  const [dialog, setDialog] = useState<Dialog>(null);
  const [opponentMenu, setOpponentMenu] = useState(false);
  const [moreMenu, setMoreMenu] = useState(false);
  const [eventsOpen, setEventsOpen] = useState(false);
  const [zoneStep, setZoneStep] = useState<ZoneStep | null>(null);
  const [flashId, setFlashId] = useState<string | null>(null);
  const [code, setCode] = useState('');
  const codeRef = useRef<HTMLInputElement>(null);

  const record = useCallback(
    (event: NewEvent) => {
      const saved = addEvent(event);
      setFlashId(saved.id);
      vibrate();
      return saved;
    },
    [addEvent],
  );

  const recordAction = (evaluation: Evaluation) => {
    const saved = record({
      type: 'action',
      playerId: selection.playerId,
      skill: selection.skill,
      evaluation,
      ...(selection.kind && { kind: selection.kind }),
    });
    // Zonas siempre activas en saque y ataque (y en la defensa fallada, que es un ataque rival que
    // nos hizo punto): alimentan los mapas de calor.
    const ours = selection.skill === 'S' || selection.skill === 'A';
    const rival = selection.skill === 'D' && evaluation === '=';
    setZoneStep(ours || rival ? { eventId: saved.id, step: 'start', rival } : null);
  };
  const recordOpponentPoint = useCallback(
    (how: 'attack' | 'serve' | 'block' | 'other') => {
      const saved = record({ type: 'opponentPoint', how });
      if (how === 'attack') setZoneStep({ eventId: saved.id, step: 'start', rival: true });
    },
    [record],
  );

  const zoneEvent = zoneStep ? match.events.find((e) => e.id === zoneStep.eventId) : undefined;
  const zoned = zoneEvent?.type === 'action' || zoneEvent?.type === 'opponentPoint';
  const activeZoneStep = zoneStep && zoned ? zoneStep : null;
  const pickZone = (zone: Zone) => {
    if (!activeZoneStep || !zoneEvent) return;
    if (zoneEvent.type !== 'action' && zoneEvent.type !== 'opponentPoint') return;
    const { id: _id, ts: _ts, ...rest } = zoneEvent;
    if (activeZoneStep.step === 'start') {
      updateEvent(zoneEvent.id, { ...rest, startZone: zone });
      setZoneStep({ ...activeZoneStep, step: 'end' });
    } else {
      updateEvent(zoneEvent.id, { ...rest, endZone: zone });
      setZoneStep(null);
    }
  };
  // Saque o ataque nuestro: de nuestra cancha a la rival; ataque rival: al revés.
  const pickOurs =
    activeZoneStep !== null && (activeZoneStep.step === 'start') !== activeZoneStep.rival;
  const zonePick: ZonePick = activeZoneStep
    ? {
        court: pickOurs ? 'ours' : 'theirs',
        onPick: pickZone,
        ...(activeZoneStep.rival && activeZoneStep.step === 'start' && { labels: RIVAL_ATTACKERS }),
      }
    : null;
  const zonePrompt = !activeZoneStep
    ? ''
    : activeZoneStep.rival
      ? activeZoneStep.step === 'start'
        ? 'Ataque rival: toca desde dónde atacó'
        : 'Ataque rival: toca dónde cayó en nuestra cancha'
      : activeZoneStep.step === 'start'
        ? 'Toca la zona de inicio en nuestra cancha'
        : 'Toca la zona donde cayó en la cancha rival';

  const runCommand = useCallback(
    (command: ParsedCommand) => {
      switch (command.type) {
        case 'undo':
          undo();
          return;
        case 'opponentError':
          record({ type: 'opponentError' });
          return;
        case 'opponentPoint':
          recordOpponentPoint(command.how);
          return;
        case 'action': {
          const { type: _t, ...action } = command;
          record({ type: 'action', ...action });
        }
      }
    },
    [record, recordOpponentPoint, undo],
  );

  const parsed = code.trim() === '' ? null : parseCode(code, match);
  const submitCode = (e: FormEvent) => {
    e.preventDefault();
    if (parsed?.ok) {
      runCommand(parsed.command);
      setCode('');
    }
  };

  // Atajos de teclado (docs/03 §5).
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (dialog !== null || isTypingElsewhere(e.target)) return;
      const key = e.key.toLowerCase();
      if ((e.ctrlKey || e.metaKey) && key === 'z') {
        e.preventDefault();
        if (e.shiftKey) redo();
        else undo();
      } else if (e.key === 'F2') {
        e.preventDefault();
        record({ type: 'opponentError' });
      } else if (e.key === 'F3') {
        e.preventDefault();
        record({ type: 'opponentPoint', how: 'other' });
      } else if (e.key === 'Escape') {
        setStored(null);
        setZoneStep(null);
        setOpponentMenu(false);
        setMoreMenu(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [dialog, record, redo, undo]);

  // El código rápido tiene el foco por defecto, solo con teclado y mouse (en tablet abriría el teclado en pantalla).
  useEffect(() => {
    if (window.matchMedia?.('(pointer: fine)').matches) codeRef.current?.focus();
  }, []);

  const submitDialog = (event: NewEvent) => {
    record(event);
    setDialog(null);
  };
  const lastPoint = lastPointText(state, match);
  const setStart = [...match.events].reverse().find((e) => e.type === 'setStart');
  const liberoIds = setStart?.type === 'setStart' ? (setStart.liberoIds ?? []) : [];

  const compact = useMediaQuery(SHORT_LANDSCAPE);
  const beach = match.modality === 'beach';
  const controlClass = compact
    ? 'h-full min-h-12 w-full px-1 text-xs whitespace-nowrap'
    : 'min-h-14 w-full';
  const scoreEl = (
    <>
      <ScoreBar match={match} state={state} />
    </>
  );
  const lastEl = (
    <>
      <p
        className="rounded-lg bg-brand-ink px-3 py-1 text-sm text-white"
        aria-live="polite"
        data-testid="last-point"
      >
        {lastPoint ? `Último punto: ${lastPoint}` : 'Todavía no hay puntos en este set'}
      </p>
    </>
  );
  const courtEl = (
    <>
      <Court
        match={match}
        state={state}
        selectedPlayerId={selection.playerId}
        onSelectPlayer={(playerId) => select({ playerId })}
        zonePick={zonePick}
      />
    </>
  );
  const zoneEl = (
    <>
      {activeZoneStep && (
        <div className="flex items-center gap-3 rounded-lg bg-blue-50 px-3 py-2" role="status">
          <span className="flex-1 font-semibold text-brand-blue">{zonePrompt}</span>
          <Button
            variant="secondary"
            onClick={() =>
              setZoneStep(
                activeZoneStep.step === 'start' ? { ...activeZoneStep, step: 'end' } : null,
              )
            }
          >
            Omitir
          </Button>
        </div>
      )}
    </>
  );
  const diagEl = (
    <>
      <DiagnosticsBar match={match} state={state} />
    </>
  );
  const skillEl = (
    <>
      <div className="w-full">
        <SkillBar
          skill={selection.skill}
          kind={selection.kind}
          onSkill={(skill) => select({ skill, kind: undefined })}
          onKind={(kind) => select({ kind })}
        />
      </div>
    </>
  );
  const evalrowEl = (
    <>
      <div className="flex flex-wrap items-stretch gap-2">
        <div className="w-full min-w-0 sm:w-auto sm:flex-1 short:w-full!">
          <EvaluationPad skill={selection.skill} onEvaluate={recordAction} />
        </div>
        <div
          className="flex w-full flex-row gap-2 sm:w-44 sm:flex-col short:w-full! short:flex-row!"
          role="toolbar"
          aria-label="Acciones del partido"
        >
          <Button
            onClick={() => record({ type: 'opponentError' })}
            className="min-h-12 flex-1 sm:w-full sm:flex-none short:w-auto! short:flex-1!"
          >
            Error rival
          </Button>
          <div className="relative flex flex-1 sm:flex-none short:flex-1!">
            <Button
              variant="danger"
              onClick={() => record({ type: 'opponentPoint', how: 'other' })}
              className="min-h-12 flex-1 rounded-r-none"
            >
              Punto rival
            </Button>
            <Button
              variant="danger"
              aria-label="Elegir cómo ganó el punto el rival"
              aria-expanded={opponentMenu}
              onClick={() => setOpponentMenu(!opponentMenu)}
              className="min-h-12 rounded-l-none border-l border-red-400 px-3"
            >
              <ChevronDown aria-hidden="true" className="size-5" />
            </Button>
            {opponentMenu && (
              <div
                className="absolute bottom-full left-0 z-20 mb-1 flex w-48 flex-col rounded-lg bg-white p-1 shadow-lg"
                role="menu"
              >
                {(
                  [
                    ['attack', 'Punto rival: ataque'],
                    ['serve', 'Punto rival: saque'],
                    ['block', 'Punto rival: bloqueo'],
                    ['other', 'Punto rival: otro'],
                  ] as const
                ).map(([how, label]) => (
                  <button
                    key={how}
                    type="button"
                    role="menuitem"
                    className="min-h-11 rounded px-3 text-left hover:bg-slate-100"
                    onClick={() => {
                      recordOpponentPoint(how);
                      setOpponentMenu(false);
                    }}
                  >
                    {label}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </>
  );
  const codeEl = (
    <>
      <div className="flex flex-col gap-1 card p-3">
        <form onSubmit={submitCode} className="flex flex-col gap-1">
          <label htmlFor="quick-code" className="text-sm font-semibold text-slate-700">
            Código rápido
          </label>
          <input
            id="quick-code"
            ref={codeRef}
            value={code}
            onChange={(e) => setCode(e.target.value)}
            autoComplete="off"
            autoCapitalize="characters"
            spellCheck={false}
            placeholder="12A#48"
            aria-invalid={parsed !== null && !parsed.ok}
            aria-describedby="quick-code-preview"
            className="min-h-11 w-full rounded-lg border-2 border-slate-300 px-3 font-mono uppercase aria-invalid:border-red-500 aria-invalid:bg-red-50"
          />
          <span
            id="quick-code-preview"
            className={`min-h-5 text-sm ${parsed && !parsed.ok ? 'text-red-700' : 'text-slate-600'}`}
          >
            {parsed === null
              ? ''
              : parsed.ok
                ? describeCommand(parsed.command, match)
                : parsed.error}
          </span>
        </form>
      </div>
    </>
  );
  const eventsEl = (
    <>
      <EventsPanel
        match={match}
        state={state}
        flashId={flashId}
        onOpen={(event) => setDialog({ type: 'edit', event })}
      />
    </>
  );
  const controlsEl = (
    <>
      <div
        className={
          compact
            ? 'grid min-h-0 flex-1 auto-rows-fr grid-cols-4 gap-1.5'
            : `grid gap-2 ${beach ? 'grid-cols-2' : 'grid-cols-3'}`
        }
        role="toolbar"
        aria-label="Controles del set"
      >
        <Button
          variant="secondary"
          onClick={undo}
          disabled={eventCount === 0}
          className={controlClass}
        >
          <Undo2 aria-hidden="true" className="size-5 shrink-0" />
          Deshacer
        </Button>
        <Button variant="secondary" onClick={redo} disabled={!canRedo} className={controlClass}>
          <Redo2 aria-hidden="true" className="size-5 shrink-0" />
          Rehacer
        </Button>
        {!beach && (
          <Button
            variant="secondary"
            onClick={() => setDialog({ type: 'sub' })}
            className={controlClass}
          >
            <ArrowLeftRight aria-hidden="true" className="size-5 shrink-0" />
            Cambio
          </Button>
        )}
        {!beach && (
          <Button
            variant="secondary"
            onClick={() => setDialog({ type: 'libero' })}
            className={controlClass}
          >
            Líbero
          </Button>
        )}
        <Button
          variant="secondary"
          onClick={() => setDialog({ type: 'timeout' })}
          className={controlClass}
        >
          <Timer aria-hidden="true" className="size-5 shrink-0" />
          Tiempo
        </Button>
        <div className="relative h-full">
          <Button
            variant="secondary"
            aria-expanded={moreMenu}
            onClick={() => setMoreMenu(!moreMenu)}
            className={controlClass}
          >
            Más
            <ChevronDown aria-hidden="true" className="size-4 shrink-0" />
          </Button>
          {moreMenu && (
            <div
              className="absolute right-0 bottom-full z-20 mb-1 flex w-60 flex-col rounded-lg bg-white p-1 shadow-lg"
              role="menu"
            >
              {(beach ? BEACH_MORE_ITEMS : MORE_ITEMS).map(([type, label]) => (
                <button
                  key={type}
                  type="button"
                  role="menuitem"
                  className="min-h-11 rounded px-3 text-left hover:bg-slate-100"
                  onClick={() => {
                    setDialog({ type });
                    setMoreMenu(false);
                  }}
                >
                  {label}
                </button>
              ))}
            </div>
          )}
        </div>
        {compact && (
          <Button
            variant="secondary"
            aria-expanded={eventsOpen}
            onClick={() => setEventsOpen(true)}
            className={`${controlClass} ${beach ? 'col-span-4' : 'col-span-2'}`}
          >
            Eventos
          </Button>
        )}
      </div>
    </>
  );

  return (
    <div
      className={
        compact
          ? 'flex h-[calc(100dvh-0.75rem)] flex-col gap-1.5'
          : 'grid gap-4 lg:grid-cols-[1fr_18rem]'
      }
    >
      {compact ? (
        <>
          <div className="grid min-h-0 flex-1 grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)] gap-2">
            <div className="flex min-h-0 flex-col gap-1">
              {scoreEl}
              {lastEl}
              {courtEl}
              {zoneEl}
              {diagEl}
            </div>
            <div className="flex min-h-0 flex-col gap-1.5 overflow-y-auto">
              {skillEl}
              {evalrowEl}
              {controlsEl}
            </div>
          </div>
          {eventsOpen && (
            <div
              className="fixed inset-y-0 right-0 z-30 flex w-80 max-w-full flex-col gap-2 bg-slate-100 p-2 shadow-2xl"
              role="dialog"
              aria-label="Eventos y código rápido"
            >
              <Button variant="secondary" onClick={() => setEventsOpen(false)} className="min-h-12">
                Cerrar
                <X aria-hidden="true" className="size-5" />
              </Button>
              {codeEl}
              <div className="flex min-h-0 flex-1 flex-col">{eventsEl}</div>
            </div>
          )}
        </>
      ) : (
        <>
          <div className="flex min-w-0 flex-col gap-3">
            {scoreEl}
            {lastEl}
            {courtEl}
            {zoneEl}
            {diagEl}
            {skillEl}
            {evalrowEl}
          </div>
          <div className="flex min-h-0 flex-col gap-3 lg:h-[calc(100dvh-5rem)]">
            {codeEl}
            {eventsEl}
            {controlsEl}
          </div>
        </>
      )}

      {beach && <BigNotice match={match} state={state} />}
      {dialog?.type === 'edit' && (
        <EventEditor
          match={match}
          event={dialog.event}
          onClose={() => setDialog(null)}
          onSave={(event) => {
            updateEvent(dialog.event.id, event);
            setDialog(null);
          }}
          onDelete={() => {
            removeEvent(dialog.event.id);
            setDialog(null);
          }}
        />
      )}
      {dialog?.type === 'sub' && (
        <SubstitutionDialog
          match={match}
          state={state}
          onClose={() => setDialog(null)}
          onSubmit={submitDialog}
        />
      )}
      {dialog?.type === 'libero' && (
        <LiberoDialog
          match={match}
          state={state}
          liberoIds={liberoIds}
          onClose={() => setDialog(null)}
          onSubmit={submitDialog}
        />
      )}
      {dialog?.type === 'timeout' && (
        <TimeoutDialog state={state} onClose={() => setDialog(null)} onSubmit={submitDialog} />
      )}
      {dialog?.type === 'setter' && (
        <SetterDialog
          match={match}
          state={state}
          onClose={() => setDialog(null)}
          onSubmit={submitDialog}
        />
      )}
      {dialog?.type === 'score' && (
        <ScoreCorrectionDialog
          match={match}
          state={state}
          onClose={() => setDialog(null)}
          onSubmit={submitDialog}
        />
      )}
      {dialog?.type === 'lineup' && beach && (
        <BeachCorrectionDialog
          match={match}
          state={state}
          onClose={() => setDialog(null)}
          onSubmit={submitDialog}
        />
      )}
      {dialog?.type === 'lineup' && !beach && (
        <LineupCorrectionDialog
          match={match}
          state={state}
          onClose={() => setDialog(null)}
          onSubmit={submitDialog}
        />
      )}
      <ConfirmDialog
        open={dialog?.type === 'endSet'}
        title="Cerrar set"
        message={`Se cerrará el set ${state.currentSet?.setNumber ?? ''} con el marcador ${state.currentSet?.score.us ?? 0}–${state.currentSet?.score.them ?? 0}. Gana quien va arriba; si hay empate, nadie.`}
        confirmLabel="Cerrar set"
        danger
        onConfirm={() => submitDialog({ type: 'setEnd', reason: 'manual' })}
        onCancel={() => setDialog(null)}
      />
    </div>
  );
}

export function ScoutingPage() {
  const match = useMatchStore((s) => s.match);
  const state = useMatchStore((s) => s.state);
  const undo = useMatchStore((s) => s.undo);
  const navigate = useNavigate();
  const inSet = state?.currentSet != null;
  useWakeLock(inSet);

  let content;
  if (match === null || state === null) {
    content = (
      <>
        <EmptyState
          text="No hay un partido en curso."
          hint="Crea un partido nuevo o continúa el guardado desde el inicio."
          home
        />
      </>
    );
  } else if (state.currentSet !== null) {
    content = <Recorder match={match} state={state} />;
  } else if (state.sets.length > 0) {
    content = (
      <div className="flex flex-col gap-3">
        <ScoreBar match={match} state={state} />
        <SetOverPanel match={match} state={state} onUndo={undo} />
      </div>
    );
  } else {
    content = (
      <>
        <Notice tone="info">No hay un set en juego.</Notice>
        <Button onClick={() => navigate(ROUTES.setStart)}>Iniciar set</Button>
      </>
    );
  }

  return (
    <>
      <div className="sr-only">
        <PageTitle>Registro en vivo</PageTitle>
      </div>
      {content}
    </>
  );
}
