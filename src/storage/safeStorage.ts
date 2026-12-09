export type ReadResult<T> =
  { status: 'empty' } | { status: 'ok'; value: T } | { status: 'corrupt' };

/** Lee y valida una clave de localStorage. Nunca lanza. */
export function readJson<T>(key: string, isValid: (value: unknown) => value is T): ReadResult<T> {
  let raw: string | null;
  try {
    raw = localStorage.getItem(key);
  } catch {
    return { status: 'corrupt' };
  }
  if (raw === null) return { status: 'empty' };
  try {
    const parsed: unknown = JSON.parse(raw);
    return isValid(parsed) ? { status: 'ok', value: parsed } : { status: 'corrupt' };
  } catch {
    return { status: 'corrupt' };
  }
}

/** Escribe una clave de localStorage. Devuelve `false` si no se pudo (cuota, modo privado…). */
export function writeJson(key: string, value: unknown): boolean {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

export function removeKey(key: string): void {
  try {
    localStorage.removeItem(key);
  } catch {
    // Nada que hacer: si no se puede borrar, la siguiente escritura lo reemplaza.
  }
}

// Utilidades de validación para datos desconocidos.
export const isRecord = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v);
export const isString = (v: unknown): v is string => typeof v === 'string';
export const isOneOf = <T extends string>(list: readonly T[], v: unknown): v is T =>
  typeof v === 'string' && list.some((item) => item === v);
export const isStringArray = (v: unknown): v is string[] =>
  Array.isArray(v) && v.every((x) => typeof x === 'string');
