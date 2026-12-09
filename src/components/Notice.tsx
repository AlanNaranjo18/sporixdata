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
      className={`mb-4 flex items-center gap-3 rounded-lg border px-4 py-2 ${colors}`}
    >
      <div className="flex-1">{children}</div>
      {onDismiss && (
        <button
          type="button"
          onClick={onDismiss}
          className="min-h-11 min-w-11 rounded font-semibold"
          aria-label="Cerrar aviso"
        >
          ✕
        </button>
      )}
    </div>
  );
}
