import { ROUTES } from '@/app/routes';
import { ButtonLink } from '@/components/Button';
import { PageTitle } from '@/components/PageTitle';
import type { Match, MatchState } from '@/domain/types';
import { teamName } from '@/features/scouting/labels';
import { useMatchStore } from '@/store/matchStore';
import { continueRoute } from './continueRoute';
import { useRosterStore } from '@/store/rosterStore';

function matchSummary(match: Match, state: MatchState): string {
  const team = match.teamName?.trim() ? `${teamName(match)} ` : '';
  const parts = [`${team}vs ${match.opponentName}`, match.date];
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
      <section className="relative mb-6 overflow-hidden rounded-3xl bg-brand-navy px-6 py-8 text-white shadow-xl shadow-brand-navy/20 short:py-4">
        <div
          aria-hidden="true"
          className="absolute -top-10 -right-10 h-56 w-24 rotate-[35deg] rounded-full brand-gradient opacity-40 blur-2xl"
        />
        <div
          aria-hidden="true"
          className="absolute -bottom-16 left-1/3 h-40 w-72 rounded-full bg-brand-teal/20 blur-3xl"
        />
        <div className="relative flex items-center gap-5">
          <img
            src={`${import.meta.env.BASE_URL}logo.png`}
            alt=""
            className="h-20 w-20 rounded-2xl shadow-lg shadow-black/30 short:h-14 short:w-14"
          />
          <div>
            <p className="text-3xl font-extrabold tracking-tight short:text-2xl" aria-hidden="true">
              Sporix<span className="brand-text">Data</span>
            </p>
            <p className="mt-1 text-xs font-medium tracking-[0.2em] text-slate-300 uppercase">
              Estadísticas de voleibol en vivo · Piso y playa
            </p>
          </div>
        </div>
      </section>
      <PageTitle>Inicio</PageTitle>
      <div className="flex max-w-md flex-col gap-4">
        {match && state && (
          <section className="card p-4">
            <h2 className="mb-1 font-bold text-brand-ink">Partido guardado</h2>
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
