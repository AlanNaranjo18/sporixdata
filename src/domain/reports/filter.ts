import type { EnrichedAction, Rally } from '../types';

/** Filtros del reporte: `null` = todos. */
export interface ReportFilter {
  setNumber: number | null;
  rotation: number | null;
}

const matches = (item: { setNumber: number; rotation: number | null }, f: ReportFilter) =>
  (f.setNumber === null || item.setNumber === f.setNumber) &&
  (f.rotation === null || item.rotation === f.rotation);

export function filterActions(
  actions: readonly EnrichedAction[],
  f: ReportFilter,
): EnrichedAction[] {
  return actions.filter((a) => matches(a, f));
}

/** Solo rallies cerrados (con ganador). */
export function filterRallies(rallies: readonly Rally[], f: ReportFilter): Rally[] {
  return rallies.filter((r) => r.winner !== null && matches(r, f));
}
