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
      <span className="text-6xl" aria-hidden="true">
        ⟳
      </span>
      <p className="text-2xl font-bold">Gira el teléfono para registrar</p>
      <p className="text-slate-300">
        El registro se usa en horizontal. En vertical puedes ver Estadísticas, Mapas, Jugadores y
        PDF.
      </p>
    </div>
  );
}
