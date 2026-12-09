import { NavLink } from 'react-router';
import { ROUTES } from '@/app/routes';

const TABS = [
  [ROUTES.scouting, 'Registro'],
  [ROUTES.report, 'Estadísticas'],
  [ROUTES.maps, 'Mapas'],
] as const;

/** Pestañas del partido en la barra superior (docs/03). */
export function MatchTabs() {
  return (
    <nav aria-label="Secciones del partido" className="flex gap-1">
      {TABS.map(([to, label]) => (
        <NavLink
          key={to}
          to={to}
          className={({ isActive }) =>
            `flex min-h-11 items-center rounded-lg px-4 font-semibold ${
              isActive ? 'bg-white/15 text-white' : 'text-slate-300 hover:text-white'
            }`
          }
        >
          {label}
        </NavLink>
      ))}
    </nav>
  );
}
