import {
  ALLOWED_EVALS,
  EVALUATIONS,
  EVALUATION_LABELS,
  KIND_BUTTON_LABELS,
  KINDS_BY_SKILL,
  SKILLS,
  SKILL_LABELS,
} from '@/domain/constants';
import type { Evaluation, Kind, Skill } from '@/domain/types';

const EVAL_COLORS: Record<Evaluation, string> = {
  '#': 'bg-green-900 text-white',
  '+': 'bg-green-700 text-white',
  '!': 'bg-slate-600 text-white',
  '-': 'bg-orange-700 text-white',
  '/': 'bg-purple-700 text-white',
  '=': 'bg-red-800 text-white',
};

interface SkillBarProps {
  skill: Skill;
  kind: Kind | undefined;
  onSkill: (skill: Skill) => void;
  onKind: (kind: Kind | undefined) => void;
}

/** Nombres cortos para los botones estrechos del celular en horizontal. */
const SKILL_SHORT: Record<Skill, string> = {
  S: 'Saque',
  R: 'Recep.',
  E: 'Armado',
  A: 'Ataque',
  B: 'Bloqueo',
  D: 'Defensa',
  F: 'Fácil',
};

export function SkillBar({ skill, kind, onSkill, onKind }: SkillBarProps) {
  const kinds = KINDS_BY_SKILL[skill];
  return (
    <div className="flex flex-col gap-2 short:gap-1.5">
      <div className="grid grid-cols-7 gap-2 short:gap-1.5" role="group" aria-label="Fundamento">
        {SKILLS.map((s) => (
          <button
            key={s}
            type="button"
            aria-label={SKILL_LABELS[s]}
            aria-pressed={s === skill}
            onClick={() => onSkill(s)}
            className={`flex h-14 min-w-0 flex-col items-center justify-center rounded-xl border-2 px-1 font-bold transition short:h-12 ${
              s === skill
                ? 'border-transparent brand-gradient text-white shadow-md shadow-brand-blue/30'
                : 'border-slate-200 bg-white text-brand-ink hover:border-brand-sky'
            }`}
          >
            <span className="text-lg leading-none">{s}</span>
            <span className="max-w-full truncate text-[10px] leading-tight font-medium">
              <span className="short:hidden">{SKILL_LABELS[s]}</span>
              <span className="hidden short:inline">{SKILL_SHORT[s]}</span>
            </span>
          </button>
        ))}
      </div>
      {kinds.length === 0 ? (
        <div className="min-h-11" aria-hidden="true" />
      ) : (
        <div
          className="flex flex-wrap items-center gap-2"
          role="group"
          aria-label={`Tipo de ${SKILL_LABELS[skill].toLowerCase()} (opcional)`}
        >
          <span className="text-xs font-semibold uppercase tracking-wide text-slate-400">Tipo</span>
          {kinds.map((k) => (
            <button
              key={k}
              type="button"
              aria-pressed={k === kind}
              onClick={() => onKind(k === kind ? undefined : k)}
              className={`min-h-11 rounded-full border px-3 text-sm short:px-2.5 short:text-xs ${
                k === kind
                  ? 'border-brand-sky bg-brand-sky/10 font-semibold text-brand-blue'
                  : 'border-slate-200 bg-white text-slate-700 hover:border-brand-sky'
              }`}
            >
              {KIND_BUTTON_LABELS[skill][k]}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

interface EvaluationPadProps {
  skill: Skill;
  onEvaluate: (evaluation: Evaluation) => void;
}

/** 6 botones grandes; las etiquetas cambian según el fundamento (docs/01 §3). */
export function EvaluationPad({ skill, onEvaluate }: EvaluationPadProps) {
  return (
    <div
      className="grid grid-cols-6 gap-2 card p-2 short:gap-1 short:p-1"
      role="group"
      aria-label="Evaluación"
    >
      {EVALUATIONS.map((e) => {
        const allowed = ALLOWED_EVALS[skill].includes(e);
        const label = EVALUATION_LABELS[skill][e] ?? '—';
        return (
          <button
            key={e}
            type="button"
            disabled={!allowed}
            aria-label={`${e} ${label}`}
            onClick={() => onEvaluate(e)}
            className={`flex h-16 min-w-0 flex-col short:h-12 items-center justify-center rounded-xl font-bold shadow-md transition active:scale-95 disabled:opacity-25 disabled:shadow-none ${EVAL_COLORS[e]}`}
          >
            <span className="text-2xl leading-none">{e}</span>
            <span className="text-[11px] font-medium">{allowed ? label : '—'}</span>
          </button>
        );
      })}
    </div>
  );
}
