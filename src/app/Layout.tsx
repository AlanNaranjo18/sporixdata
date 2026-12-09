import { Link, Outlet } from 'react-router';
import { Logo } from '@/components/Logo';
import { ROUTES } from '@/app/routes';

export function Layout() {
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
        <Outlet />
      </main>
    </div>
  );
}
