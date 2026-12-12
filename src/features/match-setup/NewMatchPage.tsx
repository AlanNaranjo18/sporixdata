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

const MIN_PLAYERS = { indoor: 6, beach: 2 } as const;
export const REPLACE_MATCH_MESSAGE = 'Se borrará el partido actual. ¿Ya descargaste el reporte?';

const radioClass =
  'flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 font-semibold text-brand-ink shadow-sm transition has-checked:border-brand-sky has-checked:bg-brand-sky/10 has-checked:text-brand-blue has-disabled:cursor-not-allowed has-disabled:opacity-50';

export function NewMatchPage() {
  const navigate = useNavigate();
  const players = useRosterStore((s) => s.players);
  const hasMatch = useMatchStore((s) => s.match !== null);
  const previousTeam = useMatchStore((s) => s.match?.teamName ?? '');
  const createMatch = useMatchStore((s) => s.createMatch);
  const [setup, setSetup] = useState<MatchSetup>(() => newMatchSetup(previousTeam));
  const [opponentError, setOpponentError] = useState<string | undefined>();
  const [confirming, setConfirming] = useState(false);
  const [pair, setPair] = useState<[string, string]>(['', '']);
  const [pairError, setPairError] = useState<string | undefined>();
  const beach = setup.modality === 'beach';
  const enough = players.length >= MIN_PLAYERS[setup.modality];

  const create = () => {
    const chosen = beach ? players.filter((p) => pair.includes(p.id)) : players;
    createMatch(beach ? { ...setup, setPoints: 21 } : setup, chosen);
    navigate(ROUTES.setStart);
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (setup.opponentName.trim() === '') {
      setOpponentError('Escribe el nombre del rival');
      return;
    }
    setOpponentError(undefined);
    if (beach && (pair[0] === '' || pair[1] === '' || pair[0] === pair[1])) {
      setPairError('Elige los dos jugadores de la pareja');
      return;
    }
    setPairError(undefined);
    if (hasMatch) setConfirming(true);
    else create();
  };

  if (players.length < MIN_PLAYERS.beach) {
    return (
      <>
        <PageTitle>Nuevo partido</PageTitle>
        <Notice tone="info">
          Para un partido de piso necesitas al menos {MIN_PLAYERS.indoor} jugadores en la plantilla,
          y para uno de playa, {MIN_PLAYERS.beach} (tienes {players.length}).
        </Notice>
        <ButtonLink to={ROUTES.roster}>Ir a la plantilla</ButtonLink>
      </>
    );
  }

  return (
    <>
      <div className="mx-auto max-w-3xl">
        <PageTitle>Nuevo partido</PageTitle>
        <form onSubmit={submit} noValidate className="card flex flex-col gap-5 p-5 sm:p-6">
          <fieldset>
            <legend className="mb-1 text-sm font-semibold text-brand-ink/80">Modalidad</legend>
            <div className="grid grid-cols-2 gap-3">
              {(
                [
                  ['indoor', 'Piso'],
                  ['beach', 'Playa'],
                ] as const
              ).map(([modality, label]) => (
                <label key={modality} className={radioClass}>
                  <input
                    type="radio"
                    name="modality"
                    value={modality}
                    checked={setup.modality === modality}
                    onChange={() => setSetup({ ...setup, modality })}
                  />
                  {label}
                </label>
              ))}
            </div>
            {!enough && (
              <p className="mt-2 text-sm text-red-700" role="alert">
                Para un partido de piso necesitas al menos {MIN_PLAYERS.indoor} jugadores en la
                plantilla (tienes {players.length}).{' '}
                <ButtonLink to={ROUTES.roster} variant="secondary" className="mt-1">
                  Ir a la plantilla
                </ButtonLink>
              </p>
            )}
          </fieldset>

          {beach && (
            <fieldset>
              <legend className="mb-1 text-sm font-semibold text-brand-ink/80">Pareja</legend>
              <div className="grid grid-cols-2 gap-3">
                {([0, 1] as const).map((i) => (
                  <label key={i} className="flex flex-col gap-1 text-sm">
                    Jugador {i + 1}
                    <select
                      className={inputClass}
                      value={pair[i]}
                      aria-invalid={pairError !== undefined}
                      onChange={(e) => {
                        const next: [string, string] = [...pair];
                        next[i] = e.target.value;
                        setPair(next);
                      }}
                    >
                      <option value="">—</option>
                      {players.map((p) => (
                        <option key={p.id} value={p.id} disabled={pair[1 - i] === p.id}>
                          #{p.number} {p.name}
                        </option>
                      ))}
                    </select>
                  </label>
                ))}
              </div>
              {pairError && (
                <p className="mt-1 text-sm text-red-700" role="alert">
                  {pairError}
                </p>
              )}
            </fieldset>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Mi equipo (opcional)" htmlFor="team">
              <input
                id="team"
                className={inputClass}
                value={setup.teamName}
                placeholder="Nosotros"
                autoComplete="off"
                onChange={(e) => setSetup({ ...setup, teamName: e.target.value })}
              />
            </Field>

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
          </div>

          {beach ? (
            <p className="text-sm text-slate-600">
              Playa: al mejor de 3 sets; sets a 21 y el 3.º a 15.
            </p>
          ) : (
            <fieldset>
              <legend className="mb-1 text-sm font-semibold text-brand-ink/80">Sets a</legend>
              <div className="grid grid-cols-2 gap-3">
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
          )}

          <div className="flex flex-col-reverse gap-3 border-t border-slate-100 pt-5 sm:flex-row sm:justify-end">
            <ButtonLink to={ROUTES.home} variant="secondary" className="sm:min-w-36">
              Cancelar
            </ButtonLink>
            <Button type="submit" disabled={!enough} className="sm:min-w-44">
              Crear partido
            </Button>
          </div>
        </form>
      </div>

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
