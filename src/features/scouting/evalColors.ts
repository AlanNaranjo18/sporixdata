import type { Evaluation } from '@/domain/types';

export const EVAL_TEXT_COLORS: Record<Evaluation, string> = {
  '#': 'text-green-800',
  '+': 'text-green-600',
  '!': 'text-slate-500',
  '-': 'text-orange-600',
  '/': 'text-purple-700',
  '=': 'text-red-700',
};
