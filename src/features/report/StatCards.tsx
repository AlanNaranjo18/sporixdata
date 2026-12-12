import type { ReactNode } from 'react';
import type { PlayerLine } from '@/domain/reports/playerStats';

/** Una estadística de la línea de un jugador (o del equipo). */
export interface StatCol {
  group: string;
  label: string;
  text: (l: PlayerLine) => string;
  /** Para colorear eficiencias y balance (verde si es > 0, rojo si es < 0). */
  tone?: (l: PlayerLine) => number | null;
}

export interface StatCardItem {
  key: string;
  title: ReactNode;
  line: PlayerLine;
  /** Fila de totales (equipo o partido): se destaca. */
  total?: boolean;
}

const toneClass = (v: number | null | undefined) =>
  v === null || v === undefined ? '' : v > 0 ? 'text-green-700' : v < 0 ? 'text-red-700' : '';

/**
 * Las mismas cifras de una tabla ancha, como tarjetas que caben a lo ancho de la pantalla
 * (sin scroll horizontal). Las columnas sin grupo (Puntos, Errores, Balance) van arriba.
 */
function Groups({
  groups,
  line,
}: {
  groups: { group: string; cols: StatCol[] }[];
  line: PlayerLine;
}) {
  return (
    <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
      {groups.map((g) => (
        <section key={g.group} className="rounded-lg bg-slate-50 px-2.5 py-2">
          <h4 className="text-[11px] font-semibold tracking-wide text-slate-500 uppercase">
            {g.group}
          </h4>
          <dl className="mt-1 grid grid-cols-[repeat(auto-fill,minmax(3rem,1fr))] gap-x-2 gap-y-1">
            {g.cols.map((c) => (
              <div key={c.label} className="flex flex-col">
                <dt className="text-[10px] text-slate-500">{c.label}</dt>
                <dd className={`text-sm font-semibold tabular-nums ${toneClass(c.tone?.(line))}`}>
                  {c.text(line)}
                </dd>
              </div>
            ))}
          </dl>
        </section>
      ))}
    </div>
  );
}

/** Columnas de la lista compacta: nombre, cifras principales y flecha. */
const ROW_GRID = 'grid grid-cols-[minmax(0,1fr)_3rem_3rem_3.5rem_1rem] items-center gap-1';

/**
 * Las mismas cifras de una tabla ancha, sin scroll horizontal. Las columnas sin grupo
 * (Puntos, Errores, Balance) van arriba. `collapsible`: lista compacta, una fila por
 * elemento, que se toca para ver el detalle.
 */
export function StatCards({
  cols,
  items,
  collapsible = false,
}: {
  cols: StatCol[];
  items: StatCardItem[];
  collapsible?: boolean;
}) {
  const headline = cols.filter((c) => c.group === '');
  const groups: { group: string; cols: StatCol[] }[] = [];
  for (const c of cols) {
    if (c.group === '') continue;
    const last = groups[groups.length - 1];
    if (last && last.group === c.group) last.cols.push(c);
    else groups.push({ group: c.group, cols: [c] });
  }

  if (collapsible) {
    return (
      <div className="overflow-hidden rounded-xl border border-slate-200">
        <div
          aria-hidden="true"
          className={`${ROW_GRID} bg-slate-50 px-3 py-2 text-[11px] font-semibold tracking-wide text-slate-500 uppercase`}
        >
          <span>Jugador</span>
          {headline.map((c) => (
            <span key={c.label} className="text-center">
              {c.label === 'Puntos' ? 'Pts' : c.label.slice(0, 3)}
            </span>
          ))}
          <span />
        </div>
        <ul className="divide-y divide-slate-100">
          {items.map(({ key, title, line, total }) => (
            <li key={key} className={total ? 'bg-brand-sky/5' : ''}>
              <details className="group">
                <summary
                  className={`${ROW_GRID} min-h-12 cursor-pointer list-none px-3 py-2 hover:bg-brand-mist/60 [&::-webkit-details-marker]:hidden`}
                >
                  <span
                    className={`truncate ${total ? 'font-bold' : 'font-medium'} text-brand-ink`}
                  >
                    {title}
                  </span>
                  {headline.map((c) => (
                    <span
                      key={c.label}
                      className={`text-center font-semibold tabular-nums ${toneClass(c.tone?.(line))}`}
                    >
                      {c.text(line)}
                    </span>
                  ))}
                  <span
                    aria-hidden="true"
                    className="text-slate-400 transition group-open:rotate-90"
                  >
                    ›
                  </span>
                </summary>
                <div className="px-3 pb-3">
                  <Groups groups={groups} line={line} />
                </div>
              </details>
            </li>
          ))}
        </ul>
      </div>
    );
  }

  return (
    <ul className="flex flex-col gap-3">
      {items.map(({ key, title, line, total }) => (
        <li
          key={key}
          className={`rounded-xl border p-3 ${
            total ? 'border-brand-sky/40 bg-brand-sky/5' : 'border-slate-200'
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
            <p className="font-semibold text-brand-ink">{title}</p>
            <dl className="flex gap-1.5">
              {headline.map((c) => (
                <div
                  key={c.label}
                  className="flex min-w-14 flex-col items-center rounded-lg bg-brand-mist px-2 py-1"
                >
                  <dt className="text-[10px] font-semibold tracking-wide text-slate-500 uppercase">
                    {c.label}
                  </dt>
                  <dd className={`font-bold tabular-nums ${toneClass(c.tone?.(line))}`}>
                    {c.text(line)}
                  </dd>
                </div>
              ))}
            </dl>
          </div>
          <div className="mt-3">
            <Groups groups={groups} line={line} />
          </div>
        </li>
      ))}
    </ul>
  );
}
