import { ArrowLeft } from 'lucide-react';
import { Link, Outlet, useLocation, useNavigate } from 'react-router';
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
  const navigate = useNavigate();
  // Sin barra del navegador (ícono de inicio del iPhone) hace falta un botón para volver.
  const goBack = () => {
    const state: unknown = window.history.state;
    const idx = typeof state === 'object' && state !== null && 'idx' in state ? state.idx : null;
    if (typeof idx === 'number' && idx > 0) void navigate(-1);
    else void navigate(ROUTES.home);
  };
  const matchRoutes: string[] = [
    ROUTES.scouting,
    ROUTES.report,
    ROUTES.maps,
    ROUTES.players,
    ROUTES.pdf,
  ];
  const inMatch = hasMatch && matchRoutes.includes(pathname);
  // Celular: en horizontal el registro ocupa toda la pantalla (sin barra, para no tocar otra
  // pestaña sin querer); en vertical el registro se reemplaza por un aviso para girar el teléfono.
  const scouting = pathname === ROUTES.scouting;

  return (
    <div className="min-h-dvh bg-brand-mist text-slate-900 print:bg-white">
      <header
        className={`${scouting ? 'short:hidden' : ''} relative bg-brand-navy ${inMatch ? 'px-3' : 'px-4'} py-2 text-white shadow-lg shadow-brand-navy/20 after:absolute after:inset-x-0 after:bottom-0 after:h-0.5 after:brand-gradient short:py-0.5 print:hidden`}
      >
        <div
          className={`mx-auto flex w-full flex-wrap items-center gap-x-4 gap-y-1 ${
            scouting ? '' : inMatch ? 'max-w-7xl' : 'max-w-6xl'
          }`}
        >
          {pathname !== ROUTES.home && (
            <button
              type="button"
              onClick={goBack}
              aria-label="Volver"
              className="-ml-1 flex min-h-11 items-center gap-1 rounded-lg px-2 font-semibold text-slate-200 hover:bg-white/10 hover:text-white"
            >
              <ArrowLeft aria-hidden="true" className="size-5" />
              <span className="short:hidden">Volver</span>
            </button>
          )}
          <Link
            to={ROUTES.home}
            className="flex min-h-11 items-center gap-2 rounded"
            aria-label="SporixData, ir al inicio"
          >
            <Logo />
          </Link>
          {inMatch && <MatchTabs />}
        </div>
      </header>
      <main className={inMatch ? 'p-3 short:p-1.5 print:p-0' : 'mx-auto max-w-6xl p-4'}>
        {matchLoadError && <Notice onDismiss={dismissMatchError}>{matchLoadError}</Notice>}
        {rosterLoadError && <Notice onDismiss={dismissRosterError}>{rosterLoadError}</Notice>}
        {(matchSaveFailed || rosterSaveFailed) && <Notice>{SAVE_FAILED}</Notice>}
        {scouting ? (
          <>
            <RotateNotice />
            <div className="phone-portrait:hidden">
              <Outlet />
            </div>
          </>
        ) : (
          <div key={pathname} className="animate-fade-up print:animate-none">
            <Outlet />
          </div>
        )}
      </main>
    </div>
  );
}
