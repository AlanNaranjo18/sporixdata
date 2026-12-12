import { OctagonX, TriangleAlert } from 'lucide-react';
import type { Match, MatchEvent, MatchState } from '@/domain/types';
import { EVAL_TEXT_COLORS } from './evalColors';
import { currentSetStartIndex, describeEvent } from './labels';

interface EventsPanelProps {
  match: Match;
  state: MatchState;
  flashId: string | null;
  onOpen: (event: MatchEvent) => void;
}

/** Historial del set actual, lo más reciente arriba (docs/03 §2). */
export function EventsPanel({ match, state, flashId, onOpen }: EventsPanelProps) {
  const start = currentSetStartIndex(match.events);
  const events = match.events.slice(start).reverse();
  const pointEnders = new Set(state.rallies.map((r) => r.endedBy));
  const flagged = new Map(state.diagnostics.map((d) => [d.eventId, d.severity]));

  return (
    <section className="flex h-full min-h-0 flex-col card" aria-labelledby="events-title">
      <h2 id="events-title" className="px-4 pt-3 pb-2 text-lg font-semibold">
        Eventos
      </h2>
      <ol className="min-h-0 flex-1 overflow-y-auto px-2 pb-2">
        {events.map((event) => {
          const severity = flagged.get(event.id);
          const isPoint = pointEnders.has(event.id);
          return (
            <li key={event.id}>
              <button
                type="button"
                onClick={() => onOpen(event)}
                className={`flex min-h-11 w-full items-center gap-2 border-b border-slate-100 px-2 py-1 text-left hover:bg-slate-50 ${
                  flashId === event.id ? 'animate-pulse bg-blue-50' : ''
                }`}
              >
                <span
                  className={`h-6 w-1 shrink-0 rounded ${isPoint ? 'bg-brand-blue' : 'bg-slate-300'}`}
                  aria-hidden="true"
                />
                <span className="flex-1">{describeEvent(event, match)}</span>
                {event.type === 'action' && (
                  <span className={`text-xl font-bold ${EVAL_TEXT_COLORS[event.evaluation]}`}>
                    {event.evaluation}
                  </span>
                )}
                {severity === 'error' && (
                  <span title="Evento ignorado" className="text-red-600">
                    <OctagonX aria-label="Evento ignorado" className="size-5" />
                  </span>
                )}
                {severity === 'warning' && (
                  <span title="Aviso" className="text-amber-500">
                    <TriangleAlert aria-label="Aviso" className="size-5" />
                  </span>
                )}
              </button>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
