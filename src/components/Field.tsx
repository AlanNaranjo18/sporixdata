import type { ReactNode } from 'react';

interface FieldProps {
  label: string;
  htmlFor: string;
  error?: string | undefined;
  children: ReactNode;
}

export const inputClass =
  'min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 shadow-sm transition focus:border-brand-sky focus:ring-2 focus:ring-brand-sky/25 focus:outline-none aria-invalid:border-red-500';

/** Etiqueta + control + mensaje de error. */
export function Field({ label, htmlFor, error, children }: FieldProps) {
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={htmlFor} className="text-sm font-semibold text-brand-ink/80">
        {label}
      </label>
      {children}
      {error && (
        <p id={`${htmlFor}-error`} className="text-sm text-red-700">
          {error}
        </p>
      )}
    </div>
  );
}
