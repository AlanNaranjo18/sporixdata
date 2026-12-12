import { useState } from 'react';
import { Button } from '@/components/Button';
import { inputClass } from '@/components/Field';
import { Modal } from '@/components/Modal';
import {
  ALLOWED_EVALS,
  EVALUATION_LABELS,
  KINDS_BY_SKILL,
  KIND_LABELS,
  SKILLS,
  SKILL_LABELS,
} from '@/domain/constants';
import { isFrontRow } from '@/domain/rules/indoor';
import type {
  Evaluation,
  Kind,
  Lineup,
  Match,
  MatchEvent,
  MatchState,
  Side,
  Skill,
  Zone,
} from '@/domain/types';
import type { NewEvent } from '@/store/matchStore';
import { HOW_LABELS, SIDE_LABELS, describeEvent, playerName, teamName } from './labels';

const ZONES: Zone[] = [1, 2, 3, 4, 5, 6, 7, 8, 9];
const selectClass = inputClass;

interface BaseProps {
  match: Match;
  state: MatchState;
  onClose: () => void;
  onSubmit: (event: NewEvent) => void;
}

function Select<T extends string>({
  id,
  label,
  value,
  options,
  onChange,
}: {
  id: string;
  label: string;
  value: T;
  options: readonly { value: T; label: string; disabled?: boolean }[];
  onChange: (v: T) => void;
}) {
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={id} className="text-sm font-semibold text-slate-700">
        {label}
      </label>
      <select
        id={id}
        className={selectClass}
        value={value}
        onChange={(e) => {
          const found = options.find((o) => o.value === e.target.value);
          if (found) onChange(found.value);
        }}
      >
        {options.map((o) => (
          <option key={o.value} value={o.value} disabled={o.disabled}>
            {o.label}
          </option>
        ))}
      </select>
    </div>
  );
}

const playerOptions = (match: Match, ids: readonly string[]) =>
  ids.map((id) => ({ value: id, label: playerName(match, id) }));

// ---------------------------------------------------------------------------
// Editor de eventos
// ---------------------------------------------------------------------------

const UNKNOWN = '__unknown__';
const NONE = '';

interface EventEditorProps {
  match: Match;
  event: MatchEvent;
  onClose: () => void;
  onSave: (event: NewEvent) => void;
  onDelete: () => void;
}

export function EventEditor({ match, event, onClose, onSave, onDelete }: EventEditorProps) {
  const [skill, setSkill] = useState<Skill>(event.type === 'action' ? event.skill : 'A');
  const [evaluation, setEvaluation] = useState<Evaluation>(
    event.type === 'action' ? event.evaluation : '+',
  );
  const [playerId, setPlayerId] = useState<string>(
    event.type === 'action' ? (event.playerId ?? UNKNOWN) : UNKNOWN,
  );
  const [kind, setKind] = useState<string>(event.type === 'action' ? (event.kind ?? NONE) : NONE);
  const zoned = event.type === 'action' || event.type === 'opponentPoint';
  const [startZone, setStartZone] = useState<string>(
    zoned ? String(event.startZone ?? NONE) : NONE,
  );
  const [endZone, setEndZone] = useState<string>(zoned ? String(event.endZone ?? NONE) : NONE);
  const [how, setHow] = useState(event.type === 'opponentPoint' ? event.how : 'other');

  const allowedEvals = ALLOWED_EVALS[skill];
  const kinds = KINDS_BY_SKILL[skill];
  const toZone = (v: string): Zone | undefined => ZONES.find((z) => String(z) === v);
  const toKind = (v: string): Kind | undefined => kinds.find((k) => k === v);

  const save = () => {
    if (event.type === 'action') {
      const ev = allowedEvals.includes(evaluation) ? evaluation : '=';
      const k = toKind(kind);
      const sz = toZone(startZone);
      const ez = toZone(endZone);
      onSave({
        type: 'action',
        playerId: playerId === UNKNOWN ? null : playerId,
        skill,
        evaluation: ev,
        ...(k && { kind: k }),
        ...(sz && { startZone: sz }),
        ...(ez && { endZone: ez }),
        ...(event.note !== undefined && { note: event.note }),
      });
    } else if (event.type === 'opponentPoint') {
      const sz = how === 'attack' ? toZone(startZone) : undefined;
      const ez = how === 'attack' ? toZone(endZone) : undefined;
      onSave({
        type: 'opponentPoint',
        how,
        ...(sz && { startZone: sz }),
        ...(ez && { endZone: ez }),
      });
    }
  };

  const editable = event.type === 'action' || event.type === 'opponentPoint';
  const zoneOptions = [
    { value: NONE, label: 'Sin zona' },
    ...ZONES.map((z) => ({ value: String(z), label: `Zona ${z}` })),
  ];

  return (
    <Modal
      title={editable ? 'Editar evento' : describeEvent(event, match)}
      onClose={onClose}
      footer={
        <>
          <Button variant="danger" onClick={onDelete}>
            Borrar
          </Button>
          <Button variant="secondary" onClick={onClose}>
            Cancelar
          </Button>
          {editable && <Button onClick={save}>Guardar</Button>}
        </>
      }
    >
      {event.type === 'action' && (
        <>
          <Select
            id="edit-player"
            label="Jugador"
            value={playerId}
            options={[
              { value: UNKNOWN, label: 'Desconocido' },
              ...playerOptions(
                match,
                match.players.map((p) => p.id),
              ),
            ]}
            onChange={setPlayerId}
          />
          <Select
            id="edit-skill"
            label="Fundamento"
            value={skill}
            options={SKILLS.map((s) => ({ value: s, label: `${s} · ${SKILL_LABELS[s]}` }))}
            onChange={(s) => {
              setSkill(s);
              if (!KINDS_BY_SKILL[s].some((k) => k === kind)) setKind(NONE);
            }}
          />
          {kinds.length > 0 && (
            <Select
              id="edit-kind"
              label="Tipo"
              value={kind}
              options={[
                { value: NONE, label: 'Sin tipo' },
                ...kinds.map((k) => ({ value: k, label: `${k} · ${KIND_LABELS[skill][k] ?? k}` })),
              ]}
              onChange={setKind}
            />
          )}
          <Select
            id="edit-eval"
            label="Evaluación"
            value={evaluation}
            options={allowedEvals.map((e) => ({
              value: e,
              label: `${e} · ${EVALUATION_LABELS[skill][e] ?? e}`,
            }))}
            onChange={setEvaluation}
          />
          <div className="grid grid-cols-2 gap-3">
            <Select
              id="edit-start"
              label="Zona de inicio"
              value={startZone}
              options={zoneOptions}
              onChange={setStartZone}
            />
            <Select
              id="edit-end"
              label="Zona de fin"
              value={endZone}
              options={zoneOptions}
              onChange={setEndZone}
            />
          </div>
        </>
      )}
      {event.type === 'opponentPoint' && (
        <>
          <Select
            id="edit-how"
            label="Cómo ganó el punto el rival"
            value={how}
            options={(['attack', 'serve', 'block', 'other'] as const).map((h) => ({
              value: h,
              label: HOW_LABELS[h],
            }))}
            onChange={setHow}
          />
          {how === 'attack' && (
            <div className="grid grid-cols-2 gap-3">
              <Select
                id="edit-start"
                label="Desde dónde atacó (cancha rival)"
                value={startZone}
                options={zoneOptions}
                onChange={setStartZone}
              />
              <Select
                id="edit-end"
                label="Dónde cayó (nuestra cancha)"
                value={endZone}
                options={zoneOptions}
                onChange={setEndZone}
              />
            </div>
          )}
        </>
      )}
      {!editable && <p className="text-slate-600">Este evento solo se puede borrar.</p>}
    </Modal>
  );
}

// ---------------------------------------------------------------------------
// Cambio
// ---------------------------------------------------------------------------

export function SubstitutionDialog({ match, state, onClose, onSubmit }: BaseProps) {
  const lineup: readonly string[] = state.lineup ?? [];
  const bench = match.players.filter((p) => !lineup.includes(p.id)).map((p) => p.id);
  const [outId, setOutId] = useState(lineup[0] ?? '');
  const [inId, setInId] = useState(bench[0] ?? '');
  return (
    <Modal
      title={`Cambio (${state.currentSet?.subsUsed ?? 0} usados)`}
      onClose={onClose}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancelar
          </Button>
          <Button
            disabled={!outId || !inId}
            onClick={() => onSubmit({ type: 'substitution', outId, inId })}
          >
            Registrar cambio
          </Button>
        </>
      }
    >
      <Select
        id="sub-out"
        label="Sale"
        value={outId}
        options={playerOptions(match, lineup)}
        onChange={setOutId}
      />
      <Select
        id="sub-in"
        label="Entra"
        value={inId}
        options={playerOptions(match, bench)}
        onChange={setInId}
      />
    </Modal>
  );
}

// ---------------------------------------------------------------------------
// Líbero
// ---------------------------------------------------------------------------

export function LiberoDialog({
  match,
  state,
  onClose,
  onSubmit,
  liberoIds,
}: BaseProps & { liberoIds: string[] }) {
  const lineup: readonly string[] = state.lineup ?? [];
  const onCourt = state.liberoOnCourt;
  const available = liberoIds.filter((id) => !lineup.includes(id));
  const backRow = lineup.filter((_, i) => !isFrontRow(i));
  const [liberoId, setLiberoId] = useState(
    available[0] ?? match.players.find((p) => !lineup.includes(p.id))?.id ?? '',
  );
  const [replacedId, setReplacedId] = useState(
    backRow.find((id) => id !== state.server) ?? backRow[0] ?? '',
  );
  const bench = match.players.filter((p) => !lineup.includes(p.id)).map((p) => p.id);

  if (onCourt) {
    return (
      <Modal
        title="Líbero"
        onClose={onClose}
        footer={
          <>
            <Button variant="secondary" onClick={onClose}>
              Cancelar
            </Button>
            <Button onClick={() => onSubmit({ type: 'liberoOut', liberoId: onCourt.liberoId })}>
              Sacar al líbero
            </Button>
          </>
        }
      >
        <p>
          {playerName(match, onCourt.liberoId)} está en cancha por{' '}
          {playerName(match, onCourt.replacedId)}. Al salir, vuelve{' '}
          {playerName(match, onCourt.replacedId)}.
        </p>
      </Modal>
    );
  }
  return (
    <Modal
      title="Entra el líbero"
      onClose={onClose}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancelar
          </Button>
          <Button
            disabled={!liberoId || !replacedId}
            onClick={() => onSubmit({ type: 'liberoIn', liberoId, replacedId })}
          >
            Registrar
          </Button>
        </>
      }
    >
      <Select
        id="libero"
        label="Líbero"
        value={liberoId}
        options={playerOptions(match, available.length > 0 ? available : bench)}
        onChange={setLiberoId}
      />
      <Select
        id="libero-replaced"
        label="Reemplaza a"
        value={replacedId}
        options={lineup.map((id, i) => ({
          value: id,
          label: `${playerName(match, id)} (P${i + 1}${isFrontRow(i) ? ', delantero' : ''})`,
        }))}
        onChange={setReplacedId}
      />
    </Modal>
  );
}

// ---------------------------------------------------------------------------
// Tiempo, armador y correcciones
// ---------------------------------------------------------------------------

export function TimeoutDialog({ state, onClose, onSubmit }: Omit<BaseProps, 'match'>) {
  const used = state.currentSet?.timeoutsUsed ?? { us: 0, them: 0 };
  return (
    <Modal
      title="Tiempo"
      onClose={onClose}
      footer={
        <Button variant="secondary" onClick={onClose}>
          Cancelar
        </Button>
      }
    >
      <div className="grid grid-cols-2 gap-3">
        {(['us', 'them'] as const).map((side: Side) => (
          <Button
            key={side}
            className="min-h-16"
            onClick={() => onSubmit({ type: 'timeout', side })}
          >
            {SIDE_LABELS[side]} ({used[side]} usados)
          </Button>
        ))}
      </div>
    </Modal>
  );
}

export function SetterDialog({ match, state, onClose, onSubmit }: BaseProps) {
  const lineup: readonly string[] = state.lineup ?? [];
  const [playerId, setPlayerId] = useState(
    state.setterId && lineup.includes(state.setterId) ? state.setterId : (lineup[0] ?? ''),
  );
  return (
    <Modal
      title="Cambiar armador"
      onClose={onClose}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancelar
          </Button>
          <Button onClick={() => onSubmit({ type: 'setterChange', playerId })}>Guardar</Button>
        </>
      }
    >
      <Select
        id="setter-change"
        label="Armador"
        value={playerId}
        options={playerOptions(match, lineup)}
        onChange={setPlayerId}
      />
    </Modal>
  );
}

export function ScoreCorrectionDialog({ match, state, onClose, onSubmit }: BaseProps) {
  const score = state.currentSet?.score ?? { us: 0, them: 0 };
  const [us, setUs] = useState(String(score.us));
  const [them, setThem] = useState(String(score.them));
  const valid = /^\d{1,2}$/.test(us) && /^\d{1,2}$/.test(them);
  return (
    <Modal
      title="Corregir marcador"
      onClose={onClose}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancelar
          </Button>
          <Button
            disabled={!valid}
            onClick={() =>
              onSubmit({ type: 'scoreCorrection', us: Number(us), them: Number(them) })
            }
          >
            Guardar
          </Button>
        </>
      }
    >
      <p className="text-sm text-slate-600">No rota ni cambia quién saca.</p>
      <div className="grid grid-cols-2 gap-3">
        <label className="flex flex-col gap-1 text-sm font-semibold">
          {teamName(match)}
          <input
            className={inputClass}
            inputMode="numeric"
            value={us}
            onChange={(e) => setUs(e.target.value.replace(/\D/g, ''))}
          />
        </label>
        <label className="flex flex-col gap-1 text-sm font-semibold">
          {match.opponentName || 'Rival'}
          <input
            className={inputClass}
            inputMode="numeric"
            value={them}
            onChange={(e) => setThem(e.target.value.replace(/\D/g, ''))}
          />
        </label>
      </div>
    </Modal>
  );
}

/** Playa: corregir el orden de saque y qué equipo saca. */
export function BeachCorrectionDialog({ match, state, onClose, onSubmit }: BaseProps) {
  const order = state.servingOrder;
  const [first, setFirst] = useState<string>(order?.[0] ?? match.players[0]?.id ?? '');
  const [servingSide, setServingSide] = useState<Side>(state.servingSide ?? 'us');
  const other = match.players.find((p) => p.id !== first)?.id;
  return (
    <Modal
      title="Corregir orden de saque"
      onClose={onClose}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancelar
          </Button>
          <Button
            disabled={other === undefined}
            onClick={() =>
              other !== undefined &&
              onSubmit({ type: 'lineupCorrection', servingOrder: [first, other], servingSide })
            }
          >
            Guardar
          </Button>
        </>
      }
    >
      <Select
        id="fix-order"
        label="Saca primero en la pareja"
        value={first}
        options={match.players.map((p) => ({ value: p.id, label: playerName(match, p.id) }))}
        onChange={setFirst}
      />
      <Select
        id="fix-serving"
        label="Saca"
        value={servingSide}
        options={[
          { value: 'us', label: teamName(match) },
          { value: 'them', label: 'Rival' },
        ]}
        onChange={setServingSide}
      />
    </Modal>
  );
}

export function LineupCorrectionDialog({ match, state, onClose, onSubmit }: BaseProps) {
  const [slots, setSlots] = useState<Lineup>(state.lineup ?? ['', '', '', '', '', '']);
  const [servingSide, setServingSide] = useState<Side>(state.servingSide ?? 'us');
  const valid = slots.every((s) => s !== '') && new Set(slots).size === 6;
  return (
    <Modal
      title="Corregir alineación y saque"
      onClose={onClose}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancelar
          </Button>
          <Button
            disabled={!valid}
            onClick={() => onSubmit({ type: 'lineupCorrection', lineup: slots, servingSide })}
          >
            Guardar
          </Button>
        </>
      }
    >
      <div className="grid grid-cols-2 gap-3">
        {slots.map((id, i) => (
          <Select
            key={i}
            id={`fix-p${i + 1}`}
            label={`P${i + 1}`}
            value={id}
            options={match.players.map((p) => ({
              value: p.id,
              label: playerName(match, p.id),
              disabled: slots.includes(p.id) && p.id !== id,
            }))}
            onChange={(v) => {
              const next: Lineup = [...slots];
              next[i] = v;
              setSlots(next);
            }}
          />
        ))}
      </div>
      <Select
        id="fix-serving"
        label="Saca"
        value={servingSide}
        options={[
          { value: 'us', label: teamName(match) },
          { value: 'them', label: 'Rival' },
        ]}
        onChange={setServingSide}
      />
    </Modal>
  );
}
