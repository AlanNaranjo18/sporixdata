import { ROUTES } from '@/app/routes';
import { ButtonLink } from '@/components/Button';
import { PageTitle } from '@/components/PageTitle';
import type { Match, MatchState } from '@/domain/types';
import { useMatchStore } from '@/store/matchStore';
import { continueRoute } from './continueRoute';
import { useRosterStore } from '@/store/rosterStore';

function matchSummary(match: Match, state: MatchState): string {
  const parts = [`vs ${match.opponentName}`, match.date];
  if (match.competition) parts.push(match.competition);
  const sets = `Sets ${state.setsWon.us}–${state.setsWon.them}`;
  if (state.finished) return `${parts.join(' · ')} · Terminado, ${sets}`;
  const current = state.currentSet;
  if (current) {
    return `${parts.join(' · ')} · Set ${current.setNumber}: ${current.score.us}–${current.score.them} · ${sets}`;
  }
  return `${parts.join(' · ')} · ${sets} · Falta iniciar el set ${state.sets.length + 1}`;
}

export function HomePage() {
  const match = useMatchStore((s) => s.match);
  const state = useMatchStore((s) => s.state);
  const playerCount = useRosterStore((s) => s.players.length);

  return (
    <>
      <PageTitle>Inicio</PageTitle>
      <div className="flex max-w-md flex-col gap-4">
        {match && state && (
          <section className="rounded-xl border border-slate-200 bg-white p-4">
            <h2 className="mb-1 font-semibold">Partido guardado</h2>
            <p className="mb-3 text-slate-700">{matchSummary(match, state)}</p>
            <ButtonLink to={continueRoute(state)} className="w-full">
              Continuar partido
            </ButtonLink>
          </section>
        )}
        <ButtonLink to={ROUTES.newMatch} variant={match ? 'secondary' : 'primary'}>
          Nuevo partido
        </ButtonLink>
        <ButtonLink to={ROUTES.roster} variant="secondary">
          Plantilla ({playerCount} {playerCount === 1 ? 'jugador' : 'jugadores'})
        </ButtonLink>
      </div>
    </>
  );
}
