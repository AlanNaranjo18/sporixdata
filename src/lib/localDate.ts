const pad = (n: number): string => String(n).padStart(2, '0');

/** Fecha `YYYY-MM-DD` en hora local (no usar toISOString(), que es UTC). */
export function localDate(date: Date = new Date()): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** Momento actual en ISO (para `ts`, `createdAt`, `updatedAt`). */
export const nowIso = (): string => new Date().toISOString();
