import type { Evaluation } from '@/domain/types';

/** Color de cada evaluación, de mejor a peor: verde, azul, gris, naranja, rosa y rojo. */
export const EVAL_BG_COLORS: Record<Evaluation, string> = {
  '#': 'bg-linear-to-b from-green-500 to-green-700 text-white shadow-green-700/30',
  '+': 'bg-linear-to-b from-brand-sky to-brand-blue text-white shadow-brand-blue/30',
  '!': 'bg-linear-to-b from-slate-400 to-slate-600 text-white shadow-slate-600/30',
  '-': 'bg-linear-to-b from-orange-400 to-orange-600 text-white shadow-orange-600/30',
  '/': 'bg-linear-to-b from-rose-500 to-rose-700 text-white shadow-rose-700/30',
  '=': 'bg-linear-to-b from-red-600 to-red-800 text-white shadow-red-800/30',
};

export const EVAL_TEXT_COLORS: Record<Evaluation, string> = {
  '#': 'text-green-700',
  '+': 'text-brand-blue',
  '!': 'text-slate-500',
  '-': 'text-orange-600',
  '/': 'text-rose-700',
  '=': 'text-red-700',
};
