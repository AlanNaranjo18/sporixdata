import { create } from 'zustand';
import { replay } from '@/domain/replay';
import type { Match, MatchEvent, MatchState, Player } from '@/domain/types';
import { localDate, nowIso } from '@/lib/localDate';
import { uuid } from '@/lib/uuid';
import { MATCH_LOAD_ERROR, clearMatch, loadMatch, saveMatch } from '@/storage/matchStorage';

type DistributiveOmit<T, K extends PropertyKey> = T extends unknown ? Omit<T, K> : never;

/** Un evento nuevo, sin `id` ni `ts` (los pone el store). */
export type NewEvent = DistributiveOmit<MatchEvent, 'id' | 'ts'>;

export interface MatchSetup {
  modality: Match['modality'];
  /** Nuestro equipo; vacío = "Nosotros". */
  teamName: string;
  opponentName: string;
  competition: string;
  date: string;
  setPoints: Match['setPoints'];
}

interface MatchStore {
  match: Match | null;
  /** Resultado memoizado de `replay(match)`; se recalcula solo cuando cambian los eventos. */
  state: MatchState | null;
  /** Eventos quitados con "deshacer", listos para "rehacer" (el último es el próximo). */
  redoStack: MatchEvent[];
  loadError: string | null;
  saveFailed: boolean;
  hydrate: () => void;
  createMatch: (setup: MatchSetup, players: Player[]) => void;
  discardMatch: () => void;
  addEvent: (event: NewEvent) => MatchEvent;
  updateEvent: (id: string, event: NewEvent) => void;
  removeEvent: (id: string) => void;
  undo: () => void;
  redo: () => void;
  dismissLoadError: () => void;
}

function initial(): Pick<MatchStore, 'match' | 'state' | 'redoStack' | 'loadError' | 'saveFailed'> {
  const result = loadMatch();
  if (result.status !== 'ok') {
    // docs/02 §4: un partido ilegible se descarta (y se avisa una sola vez).
    if (result.status === 'corrupt') clearMatch();
    return {
      match: null,
      state: null,
      redoStack: [],
      loadError: result.status === 'corrupt' ? MATCH_LOAD_ERROR : null,
      saveFailed: false,
    };
  }
  return {
    match: result.value,
    state: replay(result.value),
    redoStack: [],
    loadError: null,
    saveFailed: false,
  };
}

/** Formulario vacío; propone el nombre de nuestro equipo del partido anterior. */
export const newMatchSetup = (teamName = ''): MatchSetup => ({
  modality: 'indoor',
  teamName,
  opponentName: '',
  competition: '',
  date: localDate(),
  setPoints: 25,
});

export const useMatchStore = create<MatchStore>()((set, get) => {
  /** Reemplaza los eventos: recalcula el estado y guarda en localStorage. */
  const commit = (events: MatchEvent[], redoStack: MatchEvent[]) => {
    const current = get().match;
    if (current === null) return;
    const match: Match = { ...current, events, updatedAt: nowIso() };
    set({ match, state: replay(match), redoStack, saveFailed: !saveMatch(match) });
  };
  const events = (): MatchEvent[] => get().match?.events ?? [];

  return {
    ...initial(),
    hydrate: () => set(initial()),

    createMatch: (setup, players) => {
      const now = nowIso();
      const match: Match = {
        id: uuid(),
        schemaVersion: 1,
        ...setup,
        teamName: setup.teamName.trim(),
        opponentName: setup.opponentName.trim(),
        competition: setup.competition.trim(),
        players: players.map((p) => ({ ...p })),
        events: [],
        createdAt: now,
        updatedAt: now,
      };
      set({
        match,
        state: replay(match),
        redoStack: [],
        loadError: null,
        saveFailed: !saveMatch(match),
      });
    },

    discardMatch: () => {
      clearMatch();
      set({ match: null, state: null, redoStack: [], saveFailed: false });
    },

    addEvent: (event) => {
      const full: MatchEvent = { ...event, id: uuid(), ts: nowIso() };
      commit([...events(), full], []);
      return full;
    },

    updateEvent: (id, event) =>
      commit(
        events().map((e) => (e.id === id ? { ...event, id: e.id, ts: e.ts } : e)),
        [],
      ),

    removeEvent: (id) =>
      commit(
        events().filter((e) => e.id !== id),
        [],
      ),

    undo: () => {
      const list = events();
      const last = list[list.length - 1];
      if (last === undefined) return;
      commit(list.slice(0, -1), [...get().redoStack, last]);
    },

    redo: () => {
      const stack = get().redoStack;
      const next = stack[stack.length - 1];
      if (next === undefined) return;
      commit([...events(), next], stack.slice(0, -1));
    },

    dismissLoadError: () => set({ loadError: null }),
  };
});
