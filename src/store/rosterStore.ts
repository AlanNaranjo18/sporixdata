import { create } from 'zustand';
import type { Player } from '@/domain/types';
import { uuid } from '@/lib/uuid';
import { loadRoster, saveRoster } from '@/storage/rosterStorage';
import { hasErrors, validatePlayer, type PlayerDraft, type PlayerErrors } from './playerValidation';

export const ROSTER_LOAD_ERROR = 'No se pudo recuperar la plantilla guardada';

interface RosterStore {
  players: Player[];
  loadError: string | null;
  saveFailed: boolean;
  hydrate: () => void;
  /** Devuelve los errores de validación; si no hay, guarda el jugador. */
  addPlayer: (draft: PlayerDraft) => PlayerErrors;
  updatePlayer: (id: string, draft: PlayerDraft) => PlayerErrors;
  removePlayer: (id: string) => void;
  dismissLoadError: () => void;
}

const sortByNumber = (players: Player[]): Player[] =>
  [...players].sort((a, b) => a.number - b.number);

function initial(): Pick<RosterStore, 'players' | 'loadError' | 'saveFailed'> {
  const result = loadRoster();
  return {
    players: result.status === 'ok' ? sortByNumber(result.value) : [],
    loadError: result.status === 'corrupt' ? ROSTER_LOAD_ERROR : null,
    saveFailed: false,
  };
}

export const useRosterStore = create<RosterStore>()((set, get) => {
  const persist = (players: Player[]) => {
    const sorted = sortByNumber(players);
    set({ players: sorted, saveFailed: !saveRoster(sorted) });
  };
  const toPlayer = (id: string, draft: PlayerDraft): Player => ({
    id,
    number: draft.number ?? 0,
    name: draft.name.trim(),
    role: draft.role,
  });

  return {
    ...initial(),
    hydrate: () => set(initial()),
    addPlayer: (draft) => {
      const errors = validatePlayer(draft, get().players);
      if (!hasErrors(errors)) persist([...get().players, toPlayer(uuid(), draft)]);
      return errors;
    },
    updatePlayer: (id, draft) => {
      const errors = validatePlayer(draft, get().players, id);
      if (!hasErrors(errors)) {
        persist(get().players.map((p) => (p.id === id ? toPlayer(id, draft) : p)));
      }
      return errors;
    },
    removePlayer: (id) => persist(get().players.filter((p) => p.id !== id)),
    dismissLoadError: () => set({ loadError: null }),
  };
});
