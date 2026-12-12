import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Match, MatchEvent, Player } from '@/domain/types';
import { MATCH_KEY, clearMatch, isMatch, loadMatch, saveMatch } from '@/storage/matchStorage';
import { ROSTER_KEY, loadRoster, saveRoster } from '@/storage/rosterStorage';

const players: Player[] = [
  { id: 'p1', number: 1, name: 'Ana', role: 'S' },
  { id: 'p2', number: 0, name: 'Bea', role: 'L' },
];

const TS = '2026-12-08T12:00:00.000Z';
const allEvents: MatchEvent[] = [
  {
    id: 'a',
    ts: TS,
    type: 'setStart',
    setNumber: 1,
    firstServe: 'us',
    lineup: ['1', '2', '3', '4', '5', '6'],
    setterId: '1',
    liberoIds: ['7'],
  },
  {
    id: 'b',
    ts: TS,
    type: 'action',
    playerId: null,
    skill: 'A',
    evaluation: '#',
    kind: 'Q',
    startZone: 4,
    endZone: 8,
    note: 'x',
  },
  { id: 'c', ts: TS, type: 'opponentPoint', how: 'block' },
  { id: 'c2', ts: TS, type: 'opponentPoint', how: 'attack', startZone: 4, endZone: 5 },
  { id: 'd', ts: TS, type: 'opponentError' },
  { id: 'e', ts: TS, type: 'substitution', outId: '1', inId: '8' },
  { id: 'f', ts: TS, type: 'liberoIn', liberoId: '7', replacedId: '5' },
  { id: 'g', ts: TS, type: 'liberoOut', liberoId: '7' },
  { id: 'h', ts: TS, type: 'setterChange', playerId: '8' },
  { id: 'i', ts: TS, type: 'timeout', side: 'them' },
  { id: 'j', ts: TS, type: 'scoreCorrection', us: 3, them: 4 },
  {
    id: 'k',
    ts: TS,
    type: 'lineupCorrection',
    lineup: ['1', '2', '3', '4', '5', '6'],
    servingSide: 'us',
  },
  { id: 'l', ts: TS, type: 'setEnd', reason: 'manual' },
];

const match: Match = {
  id: 'm1',
  schemaVersion: 1,
  modality: 'indoor',
  date: '2026-12-08',
  opponentName: 'Rival',
  competition: '',
  setPoints: 25,
  players,
  events: allEvents,
  createdAt: TS,
  updatedAt: TS,
};

beforeEach(() => localStorage.clear());
afterEach(() => vi.restoreAllMocks());

describe('rosterStorage', () => {
  it('sin datos → empty', () => {
    expect(loadRoster()).toEqual({ status: 'empty' });
  });

  it('guarda y lee la plantilla', () => {
    expect(saveRoster(players)).toBe(true);
    expect(loadRoster()).toEqual({ status: 'ok', value: players });
  });

  it.each([
    ['JSON roto', '{no es json'],
    ['no es arreglo', '{"a":1}'],
    ['número fuera de rango', JSON.stringify([{ id: 'x', number: 100, name: 'X', role: 'S' }])],
    ['rol desconocido', JSON.stringify([{ id: 'x', number: 1, name: 'X', role: 'Z' }])],
  ])('%s → corrupt', (_label, raw) => {
    localStorage.setItem(ROSTER_KEY, raw);
    expect(loadRoster()).toEqual({ status: 'corrupt' });
  });
});

describe('matchStorage', () => {
  it('guarda y lee un partido con todos los tipos de evento', () => {
    expect(saveMatch(match)).toBe(true);
    expect(loadMatch()).toEqual({ status: 'ok', value: match });
  });

  it('clearMatch lo borra', () => {
    saveMatch(match);
    clearMatch();
    expect(loadMatch()).toEqual({ status: 'empty' });
  });

  it('JSON corrupto → corrupt, sin lanzar', () => {
    localStorage.setItem(MATCH_KEY, '{"schemaVersion":1,');
    expect(loadMatch()).toEqual({ status: 'corrupt' });
  });

  it('schemaVersion distinto de 1 → corrupt', () => {
    localStorage.setItem(MATCH_KEY, JSON.stringify({ ...match, schemaVersion: 2 }));
    expect(loadMatch()).toEqual({ status: 'corrupt' });
  });

  it.each([
    ['evento desconocido', { id: 'z', ts: TS, type: 'otro' }],
    ['evento sin id', { ts: TS, type: 'opponentError' }],
    [
      'acción con zona 0',
      {
        id: 'z',
        ts: TS,
        type: 'action',
        playerId: 'p1',
        skill: 'A',
        evaluation: '#',
        startZone: 0,
      },
    ],
    [
      'lineup de 5',
      {
        id: 'z',
        ts: TS,
        type: 'setStart',
        setNumber: 1,
        firstServe: 'us',
        lineup: ['1', '2', '3', '4', '5'],
      },
    ],
    [
      'punto rival con zona 10',
      { id: 'z', ts: TS, type: 'opponentPoint', how: 'attack', endZone: 10 },
    ],
    ['setEnd sin motivo', { id: 'z', ts: TS, type: 'setEnd' }],
    ['marcador no entero', { id: 'z', ts: TS, type: 'scoreCorrection', us: 1.5, them: 0 }],
  ])('%s → no es un partido válido', (_label, event) => {
    expect(isMatch({ ...match, events: [event] })).toBe(false);
  });

  it('nombre de nuestro equipo: opcional (partidos guardados antes no lo tienen), pero texto', () => {
    expect(isMatch({ ...match, teamName: 'Halcones' })).toBe(true);
    const { teamName: _omit, ...old } = { ...match, teamName: 'x' };
    expect(isMatch(old)).toBe(true);
    expect(isMatch({ ...match, teamName: 7 })).toBe(false);
  });

  it('setPoints inválido → no es un partido válido', () => {
    expect(isMatch({ ...match, setPoints: 30 })).toBe(false);
    expect(isMatch(null)).toBe(false);
  });

  it('si localStorage falla al leer o escribir, no lanza', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('bloqueado');
    });
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('cuota');
    });
    vi.spyOn(Storage.prototype, 'removeItem').mockImplementation(() => {
      throw new Error('bloqueado');
    });
    expect(loadMatch()).toEqual({ status: 'corrupt' });
    expect(saveMatch(match)).toBe(false);
    expect(() => clearMatch()).not.toThrow();
  });
});
