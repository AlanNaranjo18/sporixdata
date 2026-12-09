import { useId, useState } from 'react';
import { FORMULAS, type FormulaKey } from './formulas';

/** Botón "?" que muestra la fórmula de un indicador. */
export function HelpTip({ formula, label }: { formula: FormulaKey; label: string }) {
  const [open, setOpen] = useState(false);
  const id = useId();
  return (
    <span className="relative inline-flex align-middle print:hidden">
      <button
        type="button"
        aria-label={`Fórmula: ${label}`}
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen(!open)}
        onBlur={() => setOpen(false)}
        className="ml-1 inline-flex h-6 w-6 items-center justify-center rounded-full border border-slate-300 bg-white text-xs font-bold text-slate-600 hover:bg-slate-100"
      >
        ?
      </button>
      {open && (
        <span
          id={id}
          role="tooltip"
          className="absolute top-7 left-0 z-30 w-64 rounded-lg bg-slate-800 p-2 text-left text-xs font-normal normal-case text-white shadow-lg"
        >
          {FORMULAS[formula]}
        </span>
      )}
    </span>
  );
}
