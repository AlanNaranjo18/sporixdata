import { ArrowRight, Play, Plus, Users } from 'lucide-react';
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

/** Cuadro con el degradado de la marca para el ícono de cada tarjeta. */
function Badge({ children }: { children: ReactNode }) {
  return (
    <span
      aria-hidden="true"
      className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl brand-gradient text-white shadow-md shadow-brand-blue/25"
    >
      {children}
    </span>
  );
}

/** Líneas de una cancha de voleibol vista desde arriba, como fondo del encabezado. */
function CourtLines() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 400 200"
      preserveAspectRatio="xMidYMid slice"
      className="absolute inset-0 h-full w-full text-brand-teal/25"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
    >
      <rect x="40" y="30" width="320" height="140" rx="2" />
      <line x1="200" y1="18" x2="200" y2="182" strokeWidth="4" className="text-brand-sky/40" />
      <line x1="146" y1="30" x2="146" y2="170" strokeDasharray="6 6" />
      <line x1="254" y1="30" x2="254" y2="170" strokeDasharray="6 6" />
      <circle cx="300" cy="78" r="14" strokeWidth="2.5" className="text-brand-teal/40" />
      <path d="M288 72c8 2 16 10 18 20M292 88c4-8 12-14 22-14" strokeWidth="1.5" />
    </svg>
  );
}

function HomeCard({
  icon,
  title,
  text,
  children,
}: {
  icon: ReactNode;
  title: string;
  text: string;
  children: ReactNode;
}) {
  return (
    <section className="card flex animate-fade-up flex-col gap-4 p-5 transition hover:-translate-y-0.5 hover:shadow-lg">
      <div className="flex items-center gap-4">
        <Badge>{icon}</Badge>
        <div>
          <h2 className="text-xl font-bold text-brand-ink uppercase">{title}</h2>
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
  const score = state?.currentSet?.score;

  return (
    <>
      <section className="relative mb-6 overflow-hidden rounded-3xl bg-brand-navy px-6 py-10 text-white shadow-xl shadow-brand-navy/20 short:py-5 md:px-10">
        <CourtLines />
        <div
          aria-hidden="true"
          className="absolute -top-10 -right-10 h-56 w-24 rotate-[35deg] rounded-full brand-gradient opacity-40 blur-2xl"
        />
        <div
          aria-hidden="true"
          className="absolute -bottom-16 left-1/3 h-40 w-72 rounded-full bg-brand-teal/20 blur-3xl"
        />
        <div className="relative flex animate-fade-up flex-col items-center gap-4 text-center sm:flex-row sm:text-left">
          <img
            src={`${import.meta.env.BASE_URL}logo.png`}
            alt=""
            className="h-24 w-24 rounded-2xl shadow-lg shadow-black/40 ring-1 ring-white/10 short:h-14 short:w-14"
          />
          <div>
            <p
              className="font-display text-5xl leading-none font-bold tracking-tight uppercase short:text-3xl"
              aria-hidden="true"
            >
              Sporix<span className="brand-text">Data</span>
            </p>
            <p className="mt-2 text-xs font-medium tracking-[0.25em] text-slate-300 uppercase">
              Estadísticas de voleibol en vivo · Piso y playa
            </p>
          </div>
        </div>
      </section>
      <PageTitle>Inicio</PageTitle>
      <div className="grid gap-4 md:grid-cols-2">
        {match && state && (
          <section className="relative flex animate-fade-up flex-col gap-4 overflow-hidden rounded-2xl bg-brand-ink p-5 text-white shadow-lg shadow-brand-navy/20 md:col-span-2 md:flex-row md:items-center">
            <div aria-hidden="true" className="absolute inset-y-0 left-0 w-1.5 brand-gradient" />
            <div className="flex min-w-0 flex-1 items-center gap-4">
              <Badge>
                <Play className="size-6 fill-current" />
              </Badge>
              <div className="min-w-0">
                <h2 className="text-xl font-bold uppercase">Partido guardado</h2>
                <p className="text-sm text-slate-300">{matchSummary(match, state)}</p>
              </div>
            </div>
            {score && (
              <p
                aria-hidden="true"
                className="font-display text-4xl font-bold tabular-nums md:px-4"
              >
                {score.us}
                <span className="mx-1 text-slate-500">–</span>
                {score.them}
              </p>
            )}
            <ButtonLink to={continueRoute(state)} className="md:min-w-56">
              Continuar partido
              <ArrowRight aria-hidden="true" className="size-5" />
            </ButtonLink>
          </section>
        )}
        <HomeCard
          icon={<Plus className="size-6" />}
          title="Partido nuevo"
          text="Piso o playa: rival, fecha y formato de sets."
        >
          <ButtonLink to={ROUTES.newMatch} variant={match ? 'secondary' : 'primary'}>
            Nuevo partido
          </ButtonLink>
        </HomeCard>
        <HomeCard
          icon={<Users className="size-6" />}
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
