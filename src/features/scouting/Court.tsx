import type { Match, MatchState, Modality, Zone } from '@/domain/types';
import { COURT_PALETTES } from '@/lib/courtColors';
import { OUR_ZONES, POSITION_CELLS, THEIR_ZONES } from './courtGeometry';
import { playerName, teamName } from './labels';

/** Ficha de jugador: círculo blanco con sombra suave. */
const CHIP =
  'absolute flex h-14 w-14 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 text-lg font-extrabold tracking-tight shadow-[0_3px_8px_rgb(10_31_58/0.25)] transition sm:h-16 sm:w-16 sm:text-xl short:h-12 short:w-12 short:text-base';
/** Jugador seleccionado: borde celeste con halo luminoso. */
const SELECTED =
  'scale-105 border-brand-sky bg-white text-brand-blue shadow-[0_0_0_5px_rgb(10_166_220/0.3),0_0_22px_rgb(10_166_220/0.7)]';

export type ZonePick = {
  court: 'ours' | 'theirs';
  onPick: (zone: Zone) => void;
  /** Nombre corto bajo el número de algunas zonas (p. ej. atacantes rivales). */
  labels?: Partial<Record<Zone, string>>;
} | null;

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
  names = {},
  modality,
}: {
  modality: Modality;
  zones: Zone[][];
  label: string;
  pick: ((z: Zone) => void) | null;
  names?: Partial<Record<Zone, string>> | undefined;
}) {
  const palette = COURT_PALETTES[modality];
  // Zonas 2, 3 y 4 (junto a la red): un tono más oscuro.
  const surface = (zone: Zone) => ({
    backgroundColor: zone >= 2 && zone <= 4 ? palette.front : palette.court,
    ...(palette.grain
      ? {
          backgroundImage: `repeating-linear-gradient(0deg, ${palette.grain} 0 1px, transparent 1px 14px)`,
        }
      : {}),
  });
  return (
    <div className="grid h-full grid-cols-3 grid-rows-3" aria-label={label} role="group">
      {zones.flat().map((zone) =>
        pick ? (
          <button
            key={zone}
            type="button"
            onClick={() => pick(zone)}
            style={surface(zone)}
            aria-label={`Zona ${zone} (${label})${names[zone] ? `, ${names[zone]}` : ''}`}
            className="relative flex flex-col items-center justify-center border border-dashed border-brand-ink/25 text-2xl leading-none font-bold text-brand-blue shadow-[inset_0_0_0_999px_rgb(10_166_220/0.18)] transition hover:shadow-[inset_0_0_0_999px_rgb(10_166_220/0.38)]"
          >
            {zone}
            {names[zone] && (
              <span className="mt-0.5 text-[11px] font-semibold tracking-wide uppercase short:text-[10px]">
                {names[zone]}
              </span>
            )}
          </button>
        ) : (
          <div
            key={zone}
            className="relative border border-dashed border-white/40"
            style={surface(zone)}
          >
            <span
              className="absolute top-1 left-1.5 text-[11px] font-semibold"
              style={{ color: palette.zoneText }}
            >
              {zone}
            </span>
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
    <div className="card relative mx-auto w-full max-w-[calc((100dvh-30rem)*2)] px-5 pt-3 pb-7 short:max-w-none short:px-3 short:pt-1 short:pb-4">
      <div className="mb-5 grid grid-cols-2 text-center text-xs font-bold tracking-[0.18em] text-brand-ink/60 short:hidden">
        <span>{teamName(match).toUpperCase()}</span>
        <span>{match.opponentName.toUpperCase() || 'RIVAL'}</span>
      </div>
      <div className="relative aspect-[2/1] w-full rounded-[3px] shadow-[0_0_0_3px_#fff,0_0_0_5px_var(--color-brand-ink)]">
        <div className="grid h-full grid-cols-2">
          <div>
            <Half
              modality={match.modality}
              zones={OUR_ZONES}
              label="nuestra cancha"
              pick={zonePick?.court === 'ours' ? zonePick.onPick : null}
            />
          </div>
          <div>
            <Half
              modality={match.modality}
              zones={THEIR_ZONES}
              label="cancha rival"
              pick={zonePick?.court === 'theirs' ? zonePick.onPick : null}
              names={zonePick?.court === 'theirs' ? zonePick.labels : undefined}
            />
          </div>
        </div>
        {/* Líneas de ataque (3 m): sólidas en la cancha y punteadas por fuera */}
        {['33.333%', '66.667%'].map((left) => (
          <div
            key={left}
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0"
            style={{ left }}
          >
            <div className="absolute inset-y-0 -left-px w-0.5 bg-brand-ink/80" />
            <div className="absolute -top-4 -left-px h-3 border-l-2 border-dashed border-brand-ink/60 short:-top-3 short:h-2" />
            <div className="absolute -bottom-4 -left-px h-3 border-l-2 border-dashed border-brand-ink/60 short:-bottom-3 short:h-2" />
          </div>
        ))}
        {/* Red con malla y postes */}
        <div aria-hidden="true" className="pointer-events-none absolute inset-y-0 left-1/2">
          <div className="absolute inset-y-1 left-0.5 w-3 bg-[repeating-linear-gradient(0deg,rgb(10_31_58/0.18)_0_1px,transparent_1px_6px),repeating-linear-gradient(90deg,rgb(10_31_58/0.18)_0_1px,transparent_1px_6px)] opacity-80" />
          <div className="absolute inset-y-0 -left-[3px] w-1.5 rounded-full bg-white shadow-[0_0_0_1.5px_var(--color-brand-ink)]" />
          <div className="absolute -top-4 -left-1 h-4 w-2 rounded-full brand-gradient short:-top-3 short:h-3" />
          <div className="absolute -bottom-4 -left-1 h-4 w-2 rounded-full brand-gradient short:-bottom-3 short:h-3" />
        </div>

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
                className={`${CHIP} ${isSelected ? SELECTED : 'border-white bg-white text-brand-ink'}`}
              >
                #{player?.number ?? '?'}
                {isServer && (
                  <span
                    className="absolute -top-1 -right-1 h-4 w-4 rounded-full border-2 border-white bg-amber-400 shadow"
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
                className={`${CHIP} ${
                  isSelected
                    ? SELECTED
                    : isLibero
                      ? 'border-white bg-gradient-to-br from-brand-teal to-teal-500 text-brand-navy'
                      : 'border-white bg-white text-brand-ink'
                }`}
              >
                #{player?.number ?? '?'}
                {isServer && (
                  <span
                    className="absolute -top-1 -right-1 h-4 w-4 rounded-full border-2 border-white bg-amber-400 shadow"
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
            className={`absolute top-1/2 left-[25%] flex h-11 w-11 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 border-dashed text-lg font-bold transition ${
              selectedPlayerId === null
                ? 'border-brand-sky bg-white text-brand-blue shadow-[0_0_0_5px_rgb(10_166_220/0.25)]'
                : 'border-slate-400 bg-white/70 text-slate-500'
            }`}
          >
            ?
          </button>
        )}
      </div>
    </div>
  );
}
