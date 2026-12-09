import { useEffect } from 'react';

/** Mantiene la pantalla encendida mientras `active` sea verdadero (si el navegador lo permite). */
export function useWakeLock(active: boolean): void {
  useEffect(() => {
    if (!active || !('wakeLock' in navigator)) return;
    let sentinel: WakeLockSentinel | null = null;
    let cancelled = false;

    const request = async () => {
      try {
        const next = await navigator.wakeLock.request('screen');
        if (cancelled) await next.release();
        else sentinel = next;
      } catch {
        // Sin permiso o pestaña oculta: no es crítico.
      }
    };
    const onVisible = () => {
      if (document.visibilityState === 'visible') void request();
    };

    void request();
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      cancelled = true;
      document.removeEventListener('visibilitychange', onVisible);
      void sentinel?.release().catch(() => undefined);
    };
  }, [active]);
}

/** Vibración corta al registrar, si existe. */
export function vibrate(ms = 15): void {
  if (typeof navigator.vibrate === 'function') navigator.vibrate(ms);
}
