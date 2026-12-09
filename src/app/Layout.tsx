import { Link, Outlet } from 'react-router';
import { Logo } from '@/components/Logo';
import { Notice } from '@/components/Notice';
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

  return (
    <div className="min-h-dvh bg-slate-50 text-slate-900">
      <header className="flex items-center gap-3 bg-brand-navy px-4 py-2 text-white">
        <Link
          to={ROUTES.home}
          className="flex min-h-11 items-center gap-2 rounded"
          aria-label="SporixData, ir al inicio"
        >
          <Logo />
        </Link>
      </header>
      <main className="mx-auto max-w-6xl p-4">
        {matchLoadError && <Notice onDismiss={dismissMatchError}>{matchLoadError}</Notice>}
        {rosterLoadError && <Notice onDismiss={dismissRosterError}>{rosterLoadError}</Notice>}
        {(matchSaveFailed || rosterSaveFailed) && <Notice>{SAVE_FAILED}</Notice>}
        <Outlet />
      </main>
    </div>
  );
}
