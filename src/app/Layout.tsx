import { Link, Outlet, useLocation } from 'react-router';
import { MatchTabs } from '@/app/MatchTabs';
import { Logo } from '@/components/Logo';
import { Notice } from '@/components/Notice';
import { RotateNotice } from '@/components/RotateNotice';
import { ROUTES } from '@/app/routes';
import { useMatchStore } from '@/store/matchStore';
import { useRosterStore } from '@/store/rosterStore';

const SAVE_FAILED =
  'No se pudo guardar en este navegador. Si recargas la página, se pueden perder los últimos cambios.';

export function Layout() {
  const matchLoadError = useMatchStore((s) => s.loadError);
  const dismissMatchError = useMatchStore((s) => s.dismissLoadError);
  const matchSaveFailed = useMatchStore((s) => s.saveFailed);
  const rosterLoadError = useRosterStore((s) => s.loadError);
  const dismissRosterError = useRosterStore((s) => s.dismissLoadError);
  const rosterSaveFailed = useRosterStore((s) => s.saveFailed);
  const hasMatch = useMatchStore((s) => s.match !== null);
  const { pathname } = useLocation();
  const matchRoutes: string[] = [
    ROUTES.scouting,
    ROUTES.report,
    ROUTES.maps,
    ROUTES.players,
    ROUTES.pdf,
  ];
  const inMatch = hasMatch && matchRoutes.includes(pathname);

  return (
    <div className="min-h-dvh bg-brand-mist text-slate-900 print:bg-white">
      <RotateNotice />
      <header className="relative flex flex-wrap items-center gap-x-6 gap-y-1 bg-brand-navy px-4 py-2 text-white shadow-lg shadow-brand-navy/20 after:absolute after:inset-x-0 after:bottom-0 after:h-0.5 after:brand-gradient short:py-0.5 print:hidden">
        <Link
          to={ROUTES.home}
          className="flex min-h-11 items-center gap-2 rounded"
          aria-label="SporixData, ir al inicio"
        >
          <Logo />
        </Link>
        {inMatch && <MatchTabs />}
      </header>
      <main className={inMatch ? 'p-3 short:p-1.5 print:p-0' : 'mx-auto max-w-6xl p-4'}>
        {matchLoadError && <Notice onDismiss={dismissMatchError}>{matchLoadError}</Notice>}
        {rosterLoadError && <Notice onDismiss={dismissRosterError}>{rosterLoadError}</Notice>}
        {(matchSaveFailed || rosterSaveFailed) && <Notice>{SAVE_FAILED}</Notice>}
        <Outlet />
      </main>
    </div>
  );
}
