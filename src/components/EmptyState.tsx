import type { ReactNode } from 'react';
import { ROUTES } from '@/app/routes';
import { ButtonLink } from './Button';

/** Dibujo de una cancha con un balón, para las pantallas sin datos. */
function CourtIllustration() {
  return (
    <svg aria-hidden="true" viewBox="0 0 160 100" className="h-28 w-44" fill="none">
      <ellipse cx="80" cy="88" rx="58" ry="6" fill="currentColor" className="text-brand-ink/10" />
      <rect x="20" y="40" width="120" height="42" rx="3" className="fill-[#e8c48f]" />
      <rect x="60" y="40" width="40" height="42" className="fill-[#d9ab6b]" />
      <rect x="20" y="40" width="120" height="42" rx="3" stroke="#fff" strokeWidth="2.5" />
      <line x1="80" y1="30" x2="80" y2="86" stroke="#0a1f3a" strokeWidth="3" />
      <circle cx="80" cy="30" r="2.5" fill="#0a1f3a" />
      <g className="motion-safe:animate-bounce" style={{ transformOrigin: '112px 22px' }}>
        <circle cx="112" cy="22" r="12" fill="#fff" stroke="#0b74de" strokeWidth="2.5" />
        <path
          d="M101 18c7 1 14 7 16 15M104 30c3-8 10-13 19-13M112 10c-2 6-1 14 4 21"
          stroke="#0aa6dc"
          strokeWidth="2"
          strokeLinecap="round"
        />
      </g>
    </svg>
  );
}

/** Pantalla vacía con dibujo, mensaje y, si se indica, un botón para ir al inicio. */
export function EmptyState({
  text,
  hint,
  home = false,
  children,
}: {
  text: string;
  hint?: string;
  home?: boolean;
  children?: ReactNode;
}) {
  return (
    <div className="card flex animate-fade-up flex-col items-center gap-3 px-6 py-10 text-center">
      <CourtIllustration />
      <p className="font-display text-2xl font-bold text-brand-ink uppercase">{text}</p>
      {hint && <p className="max-w-md text-slate-600">{hint}</p>}
      {home && <ButtonLink to={ROUTES.home}>Ir al inicio</ButtonLink>}
      {children}
    </div>
  );
}
