import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router';
import { ROUTES } from '@/app/routes';
import { Button, ButtonLink } from '@/components/Button';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { Field, inputClass } from '@/components/Field';
import { Notice } from '@/components/Notice';
import { PageTitle } from '@/components/PageTitle';
import { newMatchSetup, useMatchStore, type MatchSetup } from '@/store/matchStore';
import { useRosterStore } from '@/store/rosterStore';

const MIN_INDOOR_PLAYERS = 6;
export const REPLACE_MATCH_MESSAGE = 'Se borrará el partido actual. ¿Ya descargaste el reporte?';

const radioClass =
  'flex min-h-11 cursor-pointer items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 has-checked:border-brand-blue has-checked:bg-blue-50 has-disabled:cursor-not-allowed has-disabled:opacity-50';

export function NewMatchPage() {
  const navigate = useNavigate();
  const players = useRosterStore((s) => s.players);
  const hasMatch = useMatchStore((s) => s.match !== null);
  const createMatch = useMatchStore((s) => s.createMatch);
  const [setup, setSetup] = useState<MatchSetup>(newMatchSetup);
  const [opponentError, setOpponentError] = useState<string | undefined>();
  const [confirming, setConfirming] = useState(false);

  const create = () => {
    createMatch(setup, players);
    navigate(ROUTES.setStart);
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (setup.opponentName.trim() === '') {
      setOpponentError('Escribe el nombre del rival');
      return;
    }
    setOpponentError(undefined);
    if (hasMatch) setConfirming(true);
    else create();
  };

  if (players.length < MIN_INDOOR_PLAYERS) {
    return (
      <>
        <PageTitle>Nuevo partido</PageTitle>
        <Notice tone="info">
          Para un partido de piso necesitas al menos {MIN_INDOOR_PLAYERS} jugadores en la plantilla
          (tienes {players.length}).
        </Notice>
        <ButtonLink to={ROUTES.roster}>Ir a la plantilla</ButtonLink>
      </>
    );
  }

  return (
    <>
      <PageTitle>Nuevo partido</PageTitle>
      <form onSubmit={submit} noValidate className="flex max-w-lg flex-col gap-4">
        <fieldset>
          <legend className="mb-1 text-sm font-semibold text-slate-700">Modalidad</legend>
          <div className="flex gap-3">
            <label className={radioClass}>
              <input type="radio" name="modality" value="indoor" checked readOnly />
              Piso
            </label>
            <label className={radioClass} title="Disponible en una próxima versión">
              <input type="radio" name="modality" value="beach" disabled />
              Playa (próximamente)
            </label>
          </div>
        </fieldset>

        <Field label="Rival" htmlFor="opponent" error={opponentError}>
          <input
            id="opponent"
            className={inputClass}
            value={setup.opponentName}
            autoComplete="off"
            aria-invalid={opponentError !== undefined}
            aria-describedby={opponentError ? 'opponent-error' : undefined}
            onChange={(e) => setSetup({ ...setup, opponentName: e.target.value })}
          />
        </Field>

        <Field label="Fecha" htmlFor="date">
          <input
            id="date"
            type="date"
            className={inputClass}
            value={setup.date}
            onChange={(e) => setSetup({ ...setup, date: e.target.value })}
          />
        </Field>

        <Field label="Competencia (opcional)" htmlFor="competition">
          <input
            id="competition"
            className={inputClass}
            value={setup.competition}
            autoComplete="off"
            onChange={(e) => setSetup({ ...setup, competition: e.target.value })}
          />
        </Field>

        <fieldset>
          <legend className="mb-1 text-sm font-semibold text-slate-700">Sets a</legend>
          <div className="flex gap-3">
            {([25, 21] as const).map((points) => (
              <label key={points} className={radioClass}>
                <input
                  type="radio"
                  name="setPoints"
                  value={points}
                  checked={setup.setPoints === points}
                  onChange={() => setSetup({ ...setup, setPoints: points })}
                />
                {points} puntos
              </label>
            ))}
          </div>
          <p className="mt-1 text-sm text-slate-600">El 5.º set siempre va a 15.</p>
        </fieldset>

        <div className="flex gap-3">
          <Button type="submit">Crear partido</Button>
          <ButtonLink to={ROUTES.home} variant="secondary">
            Cancelar
          </ButtonLink>
        </div>
      </form>

      <ConfirmDialog
        open={confirming}
        title="Ya hay un partido guardado"
        message={REPLACE_MATCH_MESSAGE}
        confirmLabel="Borrar y crear"
        danger
        onConfirm={() => {
          setConfirming(false);
          create();
        }}
        onCancel={() => setConfirming(false)}
      />
    </>
  );
}
