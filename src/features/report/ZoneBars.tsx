import type { ZoneShare } from '@/domain/reports/attackStats';
import { formatPct } from '@/domain/reports/format';
import type { Zone } from '@/domain/types';

const zoneLabel = (zone: Zone | null) => (zone === null ? 'Sin zona' : `Zona ${zone}`);

/** Barras de % por zona de inicio (distribución del armador o atacante del rival). */
export function ZoneBars({
  zones,
  label = zoneLabel,
  empty = 'Sin ataques.',
}: {
  zones: ZoneShare[];
  label?: (zone: Zone | null) => string;
  empty?: string;
}) {
  if (zones.length === 0) return <p className="text-sm text-slate-500">{empty}</p>;
  return (
    <ul className="flex flex-col gap-2">
      {zones.map((z) => (
        <li key={z.zone ?? 'none'}>
          <div className="flex justify-between text-sm">
            <span className="font-semibold text-brand-ink">{label(z.zone)}</span>
            <span className="font-semibold tabular-nums text-brand-ink">
              {formatPct(z.share)} <span className="text-slate-400">({z.count})</span>
            </span>
          </div>
          <div className="h-2.5 rounded-full bg-slate-100">
            <div
              className={`h-2.5 rounded-full ${z.zone === null ? 'bg-slate-400' : 'brand-gradient'}`}
              style={{ width: `${Math.round(z.share * 100)}%` }}
            />
          </div>
        </li>
      ))}
    </ul>
  );
}
