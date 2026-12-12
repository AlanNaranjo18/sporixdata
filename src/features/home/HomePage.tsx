import type { ReactNode } from 'react';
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

/** Círculo con el degradado de la marca para el ícono de cada tarjeta. */
function Badge({ children }: { children: string }) {
  return (
    <span
      aria-hidden="true"
      className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl brand-gradient text-xl font-bold text-white shadow-md shadow-brand-blue/25"
    >
      {children}
    </span>
  );
}

function HomeCard({
  icon,
  title,
  text,
  children,
}: {
  icon: string;
  title: string;
  text: string;
  children: ReactNode;
}) {
  return (
    <section className="card flex flex-col gap-4 p-5">
      <div className="flex items-center gap-4">
        <Badge>{icon}</Badge>
        <div>
          <h2 className="font-bold text-brand-ink">{title}</h2>
          <p className="text-sm text-slate-600">{text}</p>
        </div>
      </div>
      <div className="mt-auto flex flex-col">{children}</div>
    </section>
  );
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
      <div className="grid gap-4 md:grid-cols-2">
        {match && state && (
          <section className="card flex flex-col gap-4 p-5 md:col-span-2 md:flex-row md:items-center">
            <div className="flex min-w-0 flex-1 items-center gap-4">
              <Badge>▶</Badge>
              <div className="min-w-0">
                <h2 className="font-bold text-brand-ink">Partido guardado</h2>
                <p className="text-sm text-slate-600">{matchSummary(match, state)}</p>
              </div>
            </div>
            <ButtonLink to={continueRoute(state)} className="md:min-w-56">
              Continuar partido
            </ButtonLink>
          </section>
        )}
        <HomeCard
          icon="＋"
          title="Partido nuevo"
          text="Piso o playa: rival, fecha y formato de sets."
        >
          <ButtonLink to={ROUTES.newMatch} variant={match ? 'secondary' : 'primary'}>
            Nuevo partido
          </ButtonLink>
        </HomeCard>
        <HomeCard
          icon="☰"
          title="Plantilla"
          text={`${playerCount} ${playerCount === 1 ? 'jugador' : 'jugadores'} con número, nombre y rol.`}
        >
          <ButtonLink to={ROUTES.roster} variant="secondary">
            Plantilla ({playerCount} {playerCount === 1 ? 'jugador' : 'jugadores'})
          </ButtonLink>
        </HomeCard>
      </div>
    </>
  );
}
