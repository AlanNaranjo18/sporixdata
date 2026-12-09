/** `n / tot`, o `null` si `tot = 0` (docs/01 §11: se muestra `—`). */
export function ratio(n: number, tot: number): number | null {
  return tot === 0 ? null : n / tot;
}

export const EMPTY = '—';

/** Porcentaje sin decimales: `0.666… → "67 %"`. */
export function formatPct(value: number | null): string {
  return value === null ? EMPTY : `${Math.round(value * 100)} %`;
}

/** Eficiencia con 2 decimales y coma decimal: `-0.25 → "-0,25"`. */
export function formatEff(value: number | null): string {
  if (value === null) return EMPTY;
  const rounded = Math.round(value * 100) / 100;
  return (rounded === 0 ? 0 : rounded).toFixed(2).replace('.', ',');
}
