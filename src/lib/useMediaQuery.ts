import { useSyncExternalStore } from 'react';

/** `true` si la media query coincide; se actualiza al girar o cambiar el tamaño. */
export function useMediaQuery(query: string): boolean {
  return useSyncExternalStore(
    (onChange) => {
      if (typeof window.matchMedia !== 'function') return () => undefined;
      const list = window.matchMedia(query);
      list.addEventListener('change', onChange);
      return () => list.removeEventListener('change', onChange);
    },
    () => typeof window.matchMedia === 'function' && window.matchMedia(query).matches,
  );
}

/** Celular en horizontal (misma condición que la variante `short` de Tailwind). */
export const SHORT_LANDSCAPE = '(orientation: landscape) and (max-height: 520px)';
