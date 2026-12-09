import type { Match, MatchState, Zone } from '@/domain/types';
import { OUR_ZONES, POSITION_CELLS, THEIR_ZONES } from './courtGeometry';
import { playerName } from './labels';

export type ZonePick = { court: 'ours' | 'theirs'; onPick: (zone: Zone) => void } | null;

interface CourtProps {
  match: Match;
  state: MatchState;
  selectedPlayerId: string | null;
  onSelectPlayer: (id: string | null) => void;
  zonePick: ZonePick;
}

function Half({
  zones,
  label,
  pick,
}: {
  zones: Zone[][];
  label: string;
  pick: ((z: Zone) => void) | null;
}) {
  return (
    <div className="grid h-full grid-cols-3 grid-rows-3" aria-label={label} role="group">
      {zones.flat().map((zone) =>
        pick ? (
          <button
            key={zone}
            type="button"
            onClick={() => pick(zone)}
            aria-label={`Zona ${zone} (${label})`}
            className="relative border border-dashed border-slate-400/60 bg-brand-blue/10 text-2xl font-bold text-brand-blue hover:bg-brand-blue/25"
          >
            {zone}
          </button>
        ) : (
          <div key={zone} className="relative border border-dashed border-slate-300/70">
            <span className="absolute top-1 left-1.5 text-xs text-slate-400">{zone}</span>
          </div>
        ),
      )}
    </div>
  );
}

/** Cancha completa en horizontal: nosotros a la izquierda, rival a la derecha (docs/03 §2). */
export function Court({ match, state, selectedPlayerId, onSelectPlayer, zonePick }: CourtProps) {
  const lineup = state.lineup;
  const liberoId = state.liberoOnCourt?.liberoId ?? null;
  const picking = zonePick !== null;

  return (
    <div className="relative mx-auto w-full max-w-[calc((100dvh-30rem)*2)] short:max-w-none">
      <div className="mb-1 grid grid-cols-2 text-center text-xs short:hidden font-bold tracking-wider text-slate-500">
        <span>NOSOTROS</span>
        <span>{match.opponentName.toUpperCase() || 'RIVAL'}</span>
      </div>
      <div className="relative aspect-[2/1] w-full overflow-hidden rounded-xl border-2 border-slate-700 bg-sky-50">
        <div className="grid h-full grid-cols-2">
          <div className="bg-orange-100/70">
            <Half
              zones={OUR_ZONES}
              label="nuestra cancha"
              pick={zonePick?.court === 'ours' ? zonePick.onPick : null}
            />
          </div>
          <div className="bg-orange-50/70">
            <Half
              zones={THEIR_ZONES}
              label="cancha rival"
              pick={zonePick?.court === 'theirs' ? zonePick.onPick : null}
            />
          </div>
        </div>
        {/* Red */}
        <div
          className="pointer-events-none absolute inset-y-0 left-1/2 w-1.5 -translate-x-1/2 bg-slate-700"
          aria-hidden="true"
        />

        {!picking &&
          match.modality === 'beach' &&
          state.servingOrder?.map((id, i) => {
            const isServer = state.server === id;
            const isSelected = selectedPlayerId === id;
            const player = match.players.find((p) => p.id === id);
            return (
              <button
                key={id}
                type="button"
                aria-label={`${playerName(match, id)}${isServer ? ', saca' : ''}`}
                aria-pressed={isSelected}
                onClick={() => onSelectPlayer(isSelected ? null : id)}
                style={{ left: '25%', top: i === 0 ? '20%' : '80%' }}
                className={`absolute flex h-14 w-14 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 border-slate-500 bg-white text-lg font-bold text-slate-900 shadow-md transition sm:h-16 sm:w-16 sm:text-xl short:h-12 short:w-12 short:text-base ${isSelected ? 'ring-4 ring-brand-blue ring-offset-2' : ''}`}
              >
                #{player?.number ?? '?'}
                {isServer && (
                  <span
                    className="absolute -top-1 -right-1 h-4 w-4 rounded-full border-2 border-white bg-amber-400"
                    aria-hidden="true"
                  />
                )}
              </button>
            );
          })}

        {!picking &&
          lineup?.map((id, index) => {
            const cell = POSITION_CELLS[index] ?? [1, 1];
            const [row, col] = cell;
            const isServer = state.server === id;
            const isLibero = id === liberoId;
            const isSelected = selectedPlayerId === id;
            const player = match.players.find((p) => p.id === id);
            const label = `${playerName(match, id)}, P${index + 1}${isServer ? ', saca' : ''}${isLibero ? ', líbero' : ''}`;
            return (
              <button
                key={id}
                type="button"
                aria-label={label}
                aria-pressed={isSelected}
                onClick={() => onSelectPlayer(isSelected ? null : id)}
                style={{ left: `${((col + 0.5) / 6) * 100}%`, top: `${((row + 0.5) / 3) * 100}%` }}
                className={`absolute flex h-14 w-14 -translate-x-1/2 -translate-y-1/2 flex-col items-center justify-center rounded-full border-2 text-lg font-bold shadow-md transition sm:h-16 sm:w-16 sm:text-xl short:h-12 short:w-12 short:text-base ${
                  isLibero
                    ? 'border-teal-700 bg-brand-teal text-slate-900'
                    : 'border-slate-500 bg-white text-slate-900'
                } ${isSelected ? 'ring-4 ring-brand-blue ring-offset-2' : ''}`}
              >
                #{player?.number ?? '?'}
                {isServer && (
                  <span
                    className="absolute -top-1 -right-1 h-4 w-4 rounded-full border-2 border-white bg-amber-400"
                    aria-hidden="true"
                  />
                )}
              </button>
            );
          })}

        {!picking && (
          <button
            type="button"
            aria-label="Jugador desconocido"
            aria-pressed={selectedPlayerId === null}
            onClick={() => onSelectPlayer(null)}
            className={`absolute top-1/2 left-[25%] flex h-11 w-11 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 border-dashed border-slate-500 bg-white/80 text-lg font-bold text-slate-600 ${
              selectedPlayerId === null ? 'ring-4 ring-brand-blue' : ''
            }`}
          >
            ?
          </button>
        )}
      </div>
    </div>
  );
}
