import { beforeEach, describe, expect, it } from 'vitest';
import type { Lineup } from '@/domain/types';
import { MATCH_LOAD_ERROR, MATCH_KEY, loadMatch } from '@/storage/matchStorage';
import { ROSTER_KEY, loadRoster } from '@/storage/rosterStorage';
import { newMatchSetup, useMatchStore } from '@/store/matchStore';
import { ROSTER_LOAD_ERROR, useRosterStore } from '@/store/rosterStore';

const roster = () => useRosterStore.getState();
const store = () => useMatchStore.getState();

beforeEach(() => {
  localStorage.clear();
  roster().hydrate();
  store().hydrate();
});

function addSix() {
  [1, 2, 3, 4, 5, 6].forEach((n) =>
    roster().addPlayer({ number: n, name: `J${n}`, role: n === 1 ? 'S' : 'OH' }),
  );
}

function startSet() {
  const ids = roster().players.map((p) => p.id);
  const lineup: Lineup = [
    ids[0] ?? '',
    ids[1] ?? '',
    ids[2] ?? '',
    ids[3] ?? '',
    ids[4] ?? '',
    ids[5] ?? '',
  ];
  store().createMatch({ ...newMatchSetup(), opponentName: 'Rival' }, roster().players);
  store().addEvent({
    type: 'setStart',
    setNumber: 1,
    firstServe: 'us',
    lineup,
    setterId: lineup[0],
    liberoIds: [],
  });
}

describe('rosterStore', () => {
  it('agrega jugadores ordenados por número y los guarda', () => {
    expect(roster().addPlayer({ number: 7, name: ' Ana ', role: 'S' })).toEqual({});
    roster().addPlayer({ number: 2, name: 'Bea', role: 'L' });
    expect(roster().players.map((p) => [p.number, p.name])).toEqual([
      [2, 'Bea'],
      [7, 'Ana'],
    ]);
    const saved = loadRoster();
    expect(saved.status === 'ok' && saved.value.length).toBe(2);
  });

  it('valida número único 0–99 y nombre obligatorio', () => {
    roster().addPlayer({ number: 7, name: 'Ana', role: 'S' });
    expect(roster().addPlayer({ number: 7, name: 'Otra', role: 'OH' })).toEqual({
      number: 'El número 7 ya está en la plantilla',
    });
    expect(roster().addPlayer({ number: 100, name: '', role: 'OH' })).toEqual({
      number: 'El número debe estar entre 0 y 99',
      name: 'El nombre es obligatorio',
    });
    expect(roster().addPlayer({ number: null, name: 'X', role: 'OH' }).number).toBeDefined();
    expect(roster().players).toHaveLength(1);
  });

  it('edita (puede conservar su número) y borra', () => {
    roster().addPlayer({ number: 7, name: 'Ana', role: 'S' });
    const id = roster().players[0]?.id ?? '';
    expect(roster().updatePlayer(id, { number: 7, name: 'Ana María', role: 'OPP' })).toEqual({});
    expect(roster().players[0]).toMatchObject({ number: 7, name: 'Ana María', role: 'OPP' });
    roster().addPlayer({ number: 8, name: 'Bea', role: 'L' });
    expect(roster().updatePlayer(id, { number: 8, name: 'Ana', role: 'S' }).number).toBeDefined();
    roster().removePlayer(id);
    expect(roster().players.map((p) => p.number)).toEqual([8]);
  });

  it('plantilla corrupta: lista vacía y aviso', () => {
    localStorage.setItem(ROSTER_KEY, 'basura');
    roster().hydrate();
    expect(roster().players).toEqual([]);
    expect(roster().loadError).toBe(ROSTER_LOAD_ERROR);
    roster().dismissLoadError();
    expect(roster().loadError).toBeNull();
  });
});

describe('matchStore', () => {
  it('crea el partido con una copia de la plantilla y lo guarda', () => {
    addSix();
    store().createMatch(
      { ...newMatchSetup(), opponentName: ' Rival ', competition: ' Liga ' },
      roster().players,
    );
    const match = store().match;
    expect(match).toMatchObject({
      modality: 'indoor',
      opponentName: 'Rival',
      competition: 'Liga',
      setPoints: 25,
      events: [],
    });
    expect(match?.date).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(match?.players).toEqual(roster().players);
    expect(match?.players[0]).not.toBe(roster().players[0]);
    const saved = loadMatch();
    expect(saved.status === 'ok' && saved.value.id).toBe(match?.id);
  });

  it('agregar eventos recalcula el estado y guarda tras cada cambio', () => {
    addSix();
    startSet();
    expect(store().state?.currentSet?.setNumber).toBe(1);
    store().addEvent({ type: 'opponentError' });
    expect(store().state?.currentSet?.score).toEqual({ us: 1, them: 0 });
    const saved = loadMatch();
    expect(saved.status === 'ok' && saved.value.events.length).toBe(2);
  });

  it('el estado es el mismo objeto mientras no cambien los eventos', () => {
    addSix();
    startSet();
    const first = store().state;
    store().dismissLoadError();
    expect(store().state).toBe(first);
  });

  it('deshacer y rehacer 10 veces devuelve el mismo estado', () => {
    addSix();
    startSet();
    for (let i = 0; i < 10; i++)
      store().addEvent(i % 2 ? { type: 'opponentError' } : { type: 'opponentPoint', how: 'other' });
    const before = store().state;
    for (let i = 0; i < 10; i++) store().undo();
    expect(store().state?.currentSet?.score).toEqual({ us: 0, them: 0 });
    for (let i = 0; i < 10; i++) store().redo();
    expect(store().state).toEqual(before);
    store().redo(); // sin nada que rehacer
    expect(store().state).toEqual(before);
  });

  it('un evento nuevo borra la pila de rehacer', () => {
    addSix();
    startSet();
    store().addEvent({ type: 'opponentError' });
    store().undo();
    expect(store().redoStack).toHaveLength(1);
    store().addEvent({ type: 'opponentPoint', how: 'serve' });
    expect(store().redoStack).toEqual([]);
  });

  it('editar y borrar un evento antiguo', () => {
    addSix();
    startSet();
    const ev = store().addEvent({ type: 'opponentError' });
    store().addEvent({ type: 'opponentError' });
    store().updateEvent(ev.id, { type: 'opponentPoint', how: 'attack' });
    expect(store().state?.currentSet?.score).toEqual({ us: 1, them: 1 });
    expect(store().match?.events[1]?.id).toBe(ev.id);
    store().removeEvent(ev.id);
    expect(store().state?.currentSet?.score).toEqual({ us: 1, them: 0 });
  });

  it('deshacer sin eventos no hace nada; sin partido, los cambios se ignoran', () => {
    store().undo();
    store().addEvent({ type: 'opponentError' });
    expect(store().match).toBeNull();
  });

  it('al recargar (hydrate) el partido sigue ahí', () => {
    addSix();
    startSet();
    store().addEvent({ type: 'opponentError' });
    useMatchStore.setState({ match: null, state: null });
    store().hydrate();
    expect(store().state?.currentSet?.score).toEqual({ us: 1, them: 0 });
  });

  it('partido corrupto: no se rompe y muestra el aviso', () => {
    localStorage.setItem(MATCH_KEY, '{"roto":');
    store().hydrate();
    expect(store().match).toBeNull();
    expect(store().loadError).toBe(MATCH_LOAD_ERROR);
    // Se descarta: en la siguiente recarga ya no hay aviso.
    expect(localStorage.getItem(MATCH_KEY)).toBeNull();
    store().hydrate();
    expect(store().loadError).toBeNull();
  });

  it('descartar el partido lo borra de localStorage', () => {
    addSix();
    startSet();
    store().discardMatch();
    expect(store().match).toBeNull();
    expect(loadMatch()).toEqual({ status: 'empty' });
  });
});
