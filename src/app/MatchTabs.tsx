import { NavLink } from 'react-router';
import { ROUTES } from '@/app/routes';

const TABS = [
  [ROUTES.scouting, 'Registro'],
  [ROUTES.report, 'Estadísticas'],
  [ROUTES.maps, 'Mapas'],
  [ROUTES.players, 'Jugadores'],
  [ROUTES.pdf, 'PDF'],
] as const;

/** Pestañas del partido en la barra superior (docs/03). */
export function MatchTabs() {
  return (
    <nav
      aria-label="Secciones del partido"
      className="grid w-full grid-cols-5 gap-1 phone-portrait:grid-cols-4 md:ml-auto md:flex md:w-auto"
    >
      {TABS.map(([to, label]) => (
        <NavLink
          key={to}
          to={to}
          className={({ isActive }) =>
            `${to === ROUTES.scouting ? 'phone-portrait:hidden' : ''} flex min-h-11 items-center justify-center rounded-lg px-2 font-semibold sm:px-4 ${
              isActive
                ? 'bg-white/10 text-white shadow-[inset_0_-3px_0_var(--color-brand-teal)]'
                : 'text-slate-300 hover:text-white'
            }`
          }
        >
          {label}
        </NavLink>
      ))}
    </nav>
  );
}
