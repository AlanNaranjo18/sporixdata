import { EmptyState } from '@/components/EmptyState';
import { useRef, useState, type FormEvent } from 'react';
import { Button } from '@/components/Button';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { Field, inputClass } from '@/components/Field';
import { PageTitle } from '@/components/PageTitle';
import { ROLES, ROLE_LABELS } from '@/domain/constants';
import type { Player, Role } from '@/domain/types';
import type { PlayerDraft, PlayerErrors } from '@/store/playerValidation';
import { useRosterStore } from '@/store/rosterStore';

interface FormValues {
  number: string;
  name: string;
  role: Role;
}

const EMPTY: FormValues = { number: '', name: '', role: 'OH' };

const toDraft = (v: FormValues): PlayerDraft => ({
  number: v.number.trim() === '' ? null : Number(v.number),
  name: v.name,
  role: v.role,
});

const toValues = (p: Player): FormValues => ({
  number: String(p.number),
  name: p.name,
  role: p.role,
});

interface PlayerFormProps {
  idPrefix: string;
  initial: FormValues;
  submitLabel: string;
  onSubmit: (draft: PlayerDraft) => PlayerErrors;
  onCancel?: () => void;
}

function PlayerForm({ idPrefix, initial, submitLabel, onSubmit, onCancel }: PlayerFormProps) {
  const [values, setValues] = useState<FormValues>(initial);
  const [errors, setErrors] = useState<PlayerErrors>({});
  const numberRef = useRef<HTMLInputElement>(null);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const result = onSubmit(toDraft(values));
    setErrors(result);
    if (Object.keys(result).length === 0 && onCancel === undefined) {
      // Alta seguida: limpia y vuelve al número para cargar el siguiente jugador.
      setValues({ ...EMPTY, role: values.role });
      numberRef.current?.focus();
    }
  };

  const id = (name: string) => `${idPrefix}-${name}`;
  return (
    <form
      onSubmit={submit}
      noValidate
      className="grid grid-cols-1 items-start gap-3 sm:grid-cols-[7rem_1fr_10rem_auto]"
    >
      <Field label="Número" htmlFor={id('number')} error={errors.number}>
        <input
          ref={numberRef}
          id={id('number')}
          inputMode="numeric"
          pattern="[0-9]*"
          maxLength={2}
          className={inputClass}
          value={values.number}
          aria-invalid={errors.number !== undefined}
          aria-describedby={errors.number ? `${id('number')}-error` : undefined}
          onChange={(e) => setValues({ ...values, number: e.target.value.replace(/\D/g, '') })}
        />
      </Field>
      <Field label="Nombre" htmlFor={id('name')} error={errors.name}>
        <input
          id={id('name')}
          className={inputClass}
          value={values.name}
          autoComplete="off"
          aria-invalid={errors.name !== undefined}
          aria-describedby={errors.name ? `${id('name')}-error` : undefined}
          onChange={(e) => setValues({ ...values, name: e.target.value })}
        />
      </Field>
      <Field label="Rol" htmlFor={id('role')}>
        <select
          id={id('role')}
          className={inputClass}
          value={values.role}
          onChange={(e) => {
            const role = ROLES.find((r) => r === e.target.value);
            if (role) setValues({ ...values, role });
          }}
        >
          {ROLES.map((r) => (
            <option key={r} value={r}>
              {ROLE_LABELS[r]}
            </option>
          ))}
        </select>
      </Field>
      <div className="flex gap-2 sm:pt-6">
        <Button type="submit">{submitLabel}</Button>
        {onCancel && (
          <Button variant="secondary" onClick={onCancel}>
            Cancelar
          </Button>
        )}
      </div>
    </form>
  );
}

export function RosterPage() {
  const players = useRosterStore((s) => s.players);
  const addPlayer = useRosterStore((s) => s.addPlayer);
  const updatePlayer = useRosterStore((s) => s.updatePlayer);
  const removePlayer = useRosterStore((s) => s.removePlayer);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<Player | null>(null);

  return (
    <>
      <PageTitle>Plantilla</PageTitle>
      <p className="mb-4 text-slate-600">
        Los cambios en la plantilla se usan en los partidos nuevos; el partido en curso conserva su
        copia.
      </p>

      <section className="mb-6 card p-4">
        <h2 className="mb-3 font-semibold">Agregar jugador</h2>
        <PlayerForm idPrefix="new" initial={EMPTY} submitLabel="Agregar" onSubmit={addPlayer} />
      </section>

      {players.length === 0 ? (
        <EmptyState
          text="Todavía no hay jugadores."
          hint="Agrega a tu equipo con número, nombre y rol para empezar a registrar."
        />
      ) : (
        <div className="card overflow-hidden">
          <table className="w-full border-collapse">
            <caption className="sr-only">Jugadores de la plantilla</caption>
            <thead className="bg-slate-100 text-left text-sm">
              <tr>
                <th scope="col" className="p-3">
                  Número
                </th>
                <th scope="col" className="p-3">
                  Nombre
                </th>
                <th scope="col" className="p-2 sm:p-3">
                  Rol
                </th>
                <th scope="col" className="p-3">
                  <span className="sr-only">Acciones</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {players.map((p) =>
                editingId === p.id ? (
                  <tr key={p.id} className="border-t border-slate-200">
                    <td colSpan={4} className="p-3">
                      <PlayerForm
                        idPrefix={`edit-${p.id}`}
                        initial={toValues(p)}
                        submitLabel="Guardar"
                        onSubmit={(draft) => {
                          const errors = updatePlayer(p.id, draft);
                          if (Object.keys(errors).length === 0) setEditingId(null);
                          return errors;
                        }}
                        onCancel={() => setEditingId(null)}
                      />
                    </td>
                  </tr>
                ) : (
                  <tr key={p.id} className="border-t border-slate-200">
                    <td className="p-2 text-lg font-bold sm:p-3">{p.number}</td>
                    <td className="p-2 sm:p-3">{p.name}</td>
                    <td className="p-2 sm:p-3">{ROLE_LABELS[p.role]}</td>
                    <td className="p-3">
                      <div className="flex flex-col items-end gap-2 sm:flex-row sm:justify-end">
                        <Button
                          variant="secondary"
                          onClick={() => setEditingId(p.id)}
                          aria-label={`Editar a ${p.name}`}
                        >
                          Editar
                        </Button>
                        <Button
                          variant="secondary"
                          onClick={() => setDeleting(p)}
                          aria-label={`Quitar a ${p.name}`}
                        >
                          Quitar
                        </Button>
                      </div>
                    </td>
                  </tr>
                ),
              )}
            </tbody>
          </table>
        </div>
      )}

      <ConfirmDialog
        open={deleting !== null}
        title="Quitar jugador"
        message={deleting ? `¿Quitar a #${deleting.number} ${deleting.name} de la plantilla?` : ''}
        confirmLabel="Quitar"
        danger
        onConfirm={() => {
          if (deleting) removePlayer(deleting.id);
          setDeleting(null);
        }}
        onCancel={() => setDeleting(null)}
      />
    </>
  );
}
