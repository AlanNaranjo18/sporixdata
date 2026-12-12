import { Info, TriangleAlert, X } from 'lucide-react';
import type { ReactNode } from 'react';

interface NoticeProps {
  tone?: 'warning' | 'info';
  children: ReactNode;
  onDismiss?: () => void;
}

/** Aviso en línea, con botón opcional para cerrarlo. */
export function Notice({ tone = 'warning', children, onDismiss }: NoticeProps) {
  const colors =
    tone === 'warning'
      ? 'border-amber-400 bg-amber-50 text-amber-900'
      : 'border-sky-300 bg-sky-50 text-sky-900';
  return (
    <div
      role={tone === 'warning' ? 'alert' : 'status'}
      className={`mb-4 flex items-center gap-3 animate-fade-up rounded-xl border px-4 py-2 ${colors}`}
    >
      {tone === 'warning' ? (
        <TriangleAlert aria-hidden="true" className="size-5 shrink-0" />
      ) : (
        <Info aria-hidden="true" className="size-5 shrink-0" />
      )}
      <div className="flex-1">{children}</div>
      {onDismiss && (
        <button
          type="button"
          onClick={onDismiss}
          className="flex min-h-11 min-w-11 items-center justify-center rounded font-semibold"
          aria-label="Cerrar aviso"
        >
          <X aria-hidden="true" className="size-5" />
        </button>
      )}
    </div>
  );
}
