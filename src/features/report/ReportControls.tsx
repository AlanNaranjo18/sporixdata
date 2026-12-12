import { Download } from 'lucide-react';
import type { ReactNode } from 'react';
import { ROUTES } from '@/app/routes';
import { ButtonLink } from '@/components/Button';
import type { Match } from '@/domain/types';
import { Logo } from '@/components/Logo';
import { teamName } from '@/features/scouting/labels';

const selectClass =
  'min-h-11 rounded-lg border border-slate-300 bg-white px-3 text-sm font-medium text-slate-700';

export function FilterSelect<T extends string | number>({
  label,
  value,
  options,
  onChange,
  allLabel = 'Todos',
}: {
  allLabel?: string | null;
  label: string;
  value: T | null;
  options: { value: T; label: string }[];
  onChange: (value: T | null) => void;
}) {
  return (
    <label className="flex items-center gap-2 text-sm text-slate-600 print:hidden">
      {label}:
      <select
        className={selectClass}
        value={value === null ? '' : String(value)}
        onChange={(e) => {
          const found = options.find((o) => String(o.value) === e.target.value);
          onChange(found ? found.value : null);
        }}
      >
        {allLabel !== null && <option value="">{allLabel}</option>}
        {options.map((o) => (
          <option key={String(o.value)} value={String(o.value)}>
            {o.label}
          </option>
        ))}
      </select>
    </label>
  );
}

/** Botón que lleva al apartado PDF (estadísticas y mapas en un solo documento). */
export function ExportButtons() {
  return (
    <div className="flex gap-2 print:hidden">
      <ButtonLink to={ROUTES.pdf}>
        <Download aria-hidden="true" className="size-5" />
        Descargar PDF
      </ButtonLink>
    </div>
  );
}

/** Encabezado solo para la impresión: logo y datos del partido. */
export function PrintHeader({
  match,
  title,
  filters,
}: {
  match: Match;
  title: string;
  filters: string;
}) {
  return (
    <div className="mb-3 hidden items-center gap-4 border-b border-slate-300 pb-2 print:flex">
      <span className="rounded bg-brand-navy px-2 py-1 text-white">
        <Logo />
      </span>
      <div>
        <p className="text-lg font-bold">
          {title} · {teamName(match)} vs {match.opponentName}
        </p>
        <p className="text-sm text-slate-600">
          {match.date}
          {match.competition ? ` · ${match.competition}` : ''} · {filters}
        </p>
      </div>
    </div>
  );
}

export function Section({
  title,
  help,
  children,
  className = '',
}: {
  title: string;
  help?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section
      className={`break-inside-avoid card p-4 print:p-2 print:shadow-none ${className}`}
      aria-label={title}
    >
      <h2 className="mb-3 flex items-center text-xl font-bold text-brand-ink print:mb-1 print:text-base">
        {title}
        {help}
      </h2>
      {children}
    </section>
  );
}
