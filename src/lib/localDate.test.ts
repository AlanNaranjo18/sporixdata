import { describe, expect, it } from 'vitest';
import { localDate, nowIso } from '@/lib/localDate';

describe('localDate', () => {
  it('usa la fecha local con ceros a la izquierda', () => {
    expect(localDate(new Date(2026, 0, 5, 23, 59))).toBe('2026-01-05');
    expect(localDate(new Date(2026, 11, 31, 0, 1))).toBe('2026-12-31');
  });

  it('nowIso devuelve una fecha ISO', () => {
    expect(nowIso()).toMatch(/^\d{4}-\d{2}-\d{2}T/);
  });
});
