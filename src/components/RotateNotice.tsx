/** Aviso a pantalla completa en celular vertical: SporixData se usa en horizontal (docs/03). */
export function RotateNotice() {
  return (
    <div
      data-testid="rotate-notice"
      className="fixed inset-0 z-[100] hidden flex-col items-center justify-center gap-4 bg-brand-navy p-8 text-center text-white phone-portrait:flex print:hidden!"
    >
      <span className="text-6xl" aria-hidden="true">
        ⟳
      </span>
      <p className="text-2xl font-bold">Gira el teléfono</p>
      <p className="text-slate-300">SporixData se usa en horizontal.</p>
    </div>
  );
}
