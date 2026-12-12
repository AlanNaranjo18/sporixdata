import { Smartphone } from 'lucide-react';
/**
 * Registro en celular vertical (docs/03): el registro solo se usa en horizontal; en vertical se ven
 * las demás pantallas del partido.
 */
export function RotateNotice() {
  return (
    <div
      data-testid="rotate-notice"
      className="hidden flex-col items-center justify-center gap-3 rounded-2xl bg-brand-navy p-8 text-center text-white phone-portrait:flex print:hidden!"
    >
      <Smartphone
        aria-hidden="true"
        className="size-16 rotate-90 text-brand-teal motion-safe:animate-pulse"
      />
      <p className="font-display text-3xl font-bold uppercase">Gira el teléfono para registrar</p>
      <p className="text-slate-300">
        El registro se usa en horizontal. En vertical puedes ver Estadísticas, Mapas, Jugadores y
        PDF.
      </p>
    </div>
  );
}
