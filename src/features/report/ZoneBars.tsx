import type { ZoneShare } from '@/domain/reports/attackStats';
import { formatPct } from '@/domain/reports/format';

/** Barras de % por zona de inicio (distribución del armador). */
export function ZoneBars({ zones }: { zones: ZoneShare[] }) {
  if (zones.length === 0) return <p className="text-sm text-slate-500">Sin ataques.</p>;
  return (
    <ul className="flex flex-col gap-2">
      {zones.map((z) => (
        <li key={z.zone ?? 'none'}>
          <div className="flex justify-between text-sm">
            <span className="font-medium">{z.zone === null ? 'Sin zona' : `Zona ${z.zone}`}</span>
            <span className="tabular-nums">
              {formatPct(z.share)} <span className="text-slate-400">({z.count})</span>
            </span>
          </div>
          <div className="h-2 rounded-full bg-slate-100">
            <div
              className={`h-2 rounded-full ${z.zone === null ? 'bg-slate-400' : 'bg-brand-blue'}`}
              style={{ width: `${Math.round(z.share * 100)}%` }}
            />
          </div>
        </li>
      ))}
    </ul>
  );
}
