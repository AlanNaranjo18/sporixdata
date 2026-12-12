import { EmptyState } from '@/components/EmptyState';
import { useState } from 'react';
import { useNavigate } from 'react-router';
import { ROUTES } from '@/app/routes';
import { Button, ButtonLink } from '@/components/Button';
import { Notice } from '@/components/Notice';
import { PageTitle } from '@/components/PageTitle';
import { ROLE_LABELS } from '@/domain/constants';
import type { Lineup, Match, Player, Side } from '@/domain/types';
import { useMatchStore } from '@/store/matchStore';
import { teamName } from '@/features/scouting/labels';

type Slots = [string, string, string, string, string, string]; // '' = vacío; índice 0 = P1

/** Orden visual de la cancha con la red arriba: P4 P3 P2 / P5 P6 P1 (índices del lineup). */
const COURT_ORDER = [3, 2, 1, 4, 5, 0] as const;

interface SetDraft {
  slots: Slots;
  setterId: string;
  liberoIds: string[];
  firstServe: Side | null;
}

const playerLabel = (p: Player) => `#${p.number} ${p.name}`;

function toLineup(slots: Slots): Lineup | null {
  return slots.every((id) => id !== '') && new Set(slots).size === 6 ? slots : null;
}

/** Propone lo del set anterior; en el primer set, los líberos por rol. */
function initialDraft(match: Match): SetDraft {
  const previous = [...match.events]
    .reverse()
    .find((e) => e.type === 'setStart' && e.lineup !== undefined);
  if (previous?.type === 'setStart' && previous.lineup) {
    return {
      slots: [...previous.lineup],
      setterId: previous.setterId ?? '',
      liberoIds: previous.liberoIds ?? [],
      firstServe: null,
    };
  }
  return {
    slots: ['', '', '', '', '', ''],
    setterId: '',
    liberoIds: match.players.filter((p) => p.role === 'L').map((p) => p.id),
    firstServe: null,
  };
}

function SetStartForm({ match, setNumber }: { match: Match; setNumber: number }) {
  const navigate = useNavigate();
  const addEvent = useMatchStore((s) => s.addEvent);
  const [draft, setDraft] = useState<SetDraft>(() => initialDraft(match));

  const byId = new Map(match.players.map((p) => [p.id, p]));
  const onCourt = draft.slots.filter((id) => id !== '');
  const lineup = toLineup(draft.slots);

  const setSlot = (index: number, id: string) => {
    const slots: Slots = [...draft.slots];
    slots[index] = id;
    const inLineup = new Set(slots);
    let setterId = inLineup.has(draft.setterId) ? draft.setterId : '';
    // Preselecciona como armador al jugador de rol S que esté en cancha.
    if (setterId === '') setterId = slots.find((pid) => byId.get(pid)?.role === 'S') ?? '';
    setDraft({
      ...draft,
      slots,
      setterId,
      liberoIds: draft.liberoIds.filter((l) => !inLineup.has(l)),
    });
  };

  const toggleLibero = (id: string) =>
    setDraft({
      ...draft,
      liberoIds: draft.liberoIds.includes(id)
        ? draft.liberoIds.filter((l) => l !== id)
        : [...draft.liberoIds, id],
    });

  const missing: string[] = [];
  if (lineup === null) missing.push('los 6 jugadores');
  if (draft.setterId === '') missing.push('el armador');
  if (draft.firstServe === null) missing.push('quién saca');

  const start = () => {
    if (lineup === null || draft.setterId === '' || draft.firstServe === null) return;
    addEvent({
      type: 'setStart',
      setNumber,
      firstServe: draft.firstServe,
      lineup,
      setterId: draft.setterId,
      liberoIds: draft.liberoIds,
    });
    navigate(ROUTES.scouting);
  };

  const bench = match.players.filter((p) => !onCourt.includes(p.id));

  return (
    <div className="flex flex-col gap-6">
      <h2 className="text-xl font-semibold">Set {setNumber}</h2>

      <section aria-labelledby="court-title">
        <h3 id="court-title" className="mb-2 font-semibold">
          Alineación (red arriba)
        </h3>
        <div className="max-w-xl rounded-xl border-4 border-white bg-orange-200 p-3 shadow-inner">
          <div className="mb-3 h-2 rounded bg-slate-700" aria-hidden="true" />
          <div className="grid grid-cols-3 gap-3">
            {COURT_ORDER.map((index) => {
              const id = `pos-${index + 1}`;
              return (
                <div key={index} className="flex flex-col gap-1 rounded-lg bg-white/80 p-2">
                  <label htmlFor={id} className="text-sm font-bold">
                    P{index + 1}
                  </label>
                  <select
                    id={id}
                    className="min-h-12 rounded border border-slate-300 bg-white px-2"
                    value={draft.slots[index]}
                    onChange={(e) => setSlot(index, e.target.value)}
                  >
                    <option value="">—</option>
                    {match.players.map((p) => (
                      <option
                        key={p.id}
                        value={p.id}
                        disabled={onCourt.includes(p.id) && draft.slots[index] !== p.id}
                      >
                        {playerLabel(p)}
                      </option>
                    ))}
                  </select>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      <div className="grid max-w-xl gap-6 sm:grid-cols-2">
        <div className="flex flex-col gap-1">
          <label htmlFor="setter" className="font-semibold">
            Armador
          </label>
          <select
            id="setter"
            className="min-h-11 rounded-lg border border-slate-300 bg-white px-3"
            value={draft.setterId}
            onChange={(e) => setDraft({ ...draft, setterId: e.target.value })}
          >
            <option value="">—</option>
            {onCourt.map((pid) => {
              const p = byId.get(pid);
              return p ? (
                <option key={pid} value={pid}>
                  {playerLabel(p)} ({ROLE_LABELS[p.role]})
                </option>
              ) : null;
            })}
          </select>
        </div>

        <fieldset>
          <legend className="mb-1 font-semibold">Quién saca primero</legend>
          <div className="flex gap-2">
            {(
              [
                ['us', teamName(match)],
                ['them', 'Rival'],
              ] as const
            ).map(([side, label]) => (
              <Button
                key={side}
                variant={draft.firstServe === side ? 'primary' : 'secondary'}
                aria-pressed={draft.firstServe === side}
                onClick={() => setDraft({ ...draft, firstServe: side })}
                className="flex-1"
              >
                {label}
              </Button>
            ))}
          </div>
        </fieldset>
      </div>

      <fieldset className="max-w-xl">
        <legend className="mb-1 font-semibold">Líbero</legend>
        {bench.length === 0 ? (
          <p className="text-slate-600">No hay jugadores fuera de la alineación.</p>
        ) : (
          <div className="flex flex-wrap gap-2">
            {bench.map((p) => (
              <label
                key={p.id}
                className="flex min-h-11 cursor-pointer items-center gap-2 rounded-lg border border-slate-300 bg-white px-3 has-checked:border-brand-blue has-checked:bg-blue-50"
              >
                <input
                  type="checkbox"
                  checked={draft.liberoIds.includes(p.id)}
                  onChange={() => toggleLibero(p.id)}
                />
                {playerLabel(p)}
              </label>
            ))}
          </div>
        )}
      </fieldset>

      <div className="flex flex-wrap items-center gap-3">
        <Button onClick={start} disabled={missing.length > 0}>
          Iniciar set {setNumber}
        </Button>
        {missing.length > 0 && <p className="text-slate-600">Falta elegir {missing.join(', ')}.</p>}
      </div>
    </div>
  );
}

/** Playa (docs/03 §1): los 2 jugadores, orden de saque y quién saca. Propone el orden del set anterior. */
function BeachSetStartForm({ match, setNumber }: { match: Match; setNumber: number }) {
  const navigate = useNavigate();
  const addEvent = useMatchStore((s) => s.addEvent);
  const previous = [...match.events]
    .reverse()
    .find((e) => e.type === 'setStart' && e.servingOrder !== undefined);
  const [firstServer, setFirstServer] = useState<string>(
    previous?.type === 'setStart' ? (previous.servingOrder?.[0] ?? '') : '',
  );
  const [firstServe, setFirstServe] = useState<Side | null>(null);
  const [a, b] = match.players;

  if (a === undefined || b === undefined) {
    return <Notice tone="info">El partido de playa necesita 2 jugadores.</Notice>;
  }
  const missing: string[] = [];
  if (firstServer === '') missing.push('quién saca primero en la pareja');
  if (firstServe === null) missing.push('qué equipo saca');

  const start = () => {
    if (firstServer === '' || firstServe === null) return;
    const other = firstServer === a.id ? b.id : a.id;
    addEvent({ type: 'setStart', setNumber, firstServe, servingOrder: [firstServer, other] });
    navigate(ROUTES.scouting);
  };

  return (
    <div className="flex max-w-xl flex-col gap-6">
      <h2 className="text-xl font-semibold">Set {setNumber}</h2>
      <p className="text-slate-600">
        Pareja: {playerLabel(a)} y {playerLabel(b)}
      </p>
      <fieldset>
        <legend className="mb-1 font-semibold">Orden de saque: saca primero</legend>
        <div className="flex gap-2">
          {[a, b].map((p) => (
            <Button
              key={p.id}
              variant={firstServer === p.id ? 'primary' : 'secondary'}
              aria-pressed={firstServer === p.id}
              onClick={() => setFirstServer(p.id)}
              className="flex-1"
            >
              {playerLabel(p)}
            </Button>
          ))}
        </div>
      </fieldset>
      <fieldset>
        <legend className="mb-1 font-semibold">Quién saca primero</legend>
        <div className="flex gap-2">
          {(
            [
              ['us', teamName(match)],
              ['them', 'Rival'],
            ] as const
          ).map(([side, label]) => (
            <Button
              key={side}
              variant={firstServe === side ? 'primary' : 'secondary'}
              aria-pressed={firstServe === side}
              onClick={() => setFirstServe(side)}
              className="flex-1"
            >
              {label}
            </Button>
          ))}
        </div>
      </fieldset>
      <div className="flex flex-wrap items-center gap-3">
        <Button onClick={start} disabled={missing.length > 0}>
          Iniciar set {setNumber}
        </Button>
        {missing.length > 0 && <p className="text-slate-600">Falta elegir {missing.join(', ')}.</p>}
      </div>
    </div>
  );
}

export function SetStartPage() {
  const match = useMatchStore((s) => s.match);
  const state = useMatchStore((s) => s.state);

  let content;
  if (match === null || state === null) {
    content = (
      <>
        <EmptyState
          text="No hay un partido en curso."
          hint="Crea un partido nuevo o continúa el guardado desde el inicio."
          home
        />
        <ButtonLink to={ROUTES.newMatch}>Nuevo partido</ButtonLink>
      </>
    );
  } else if (state.finished) {
    content = (
      <>
        <Notice tone="info">El partido ya terminó.</Notice>
        <ButtonLink to={ROUTES.report}>Ver reporte</ButtonLink>
      </>
    );
  } else if (state.currentSet !== null) {
    content = (
      <>
        <Notice tone="info">El set {state.currentSet.setNumber} está en juego.</Notice>
        <ButtonLink to={ROUTES.scouting}>Ir al registro</ButtonLink>
      </>
    );
  } else {
    const setNumber = state.sets.length + 1;
    content =
      match.modality === 'beach' ? (
        <BeachSetStartForm key={setNumber} match={match} setNumber={setNumber} />
      ) : (
        <SetStartForm key={setNumber} match={match} setNumber={setNumber} />
      );
  }

  return (
    <>
      <PageTitle>Inicio de set</PageTitle>
      {content}
    </>
  );
}
