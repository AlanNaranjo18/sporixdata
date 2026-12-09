// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { replay } from '../replay';
import type { Lineup, Match } from '../types';
import {
  act,
  buildIndoorMatch,
  codes,
  er,
  liberoIn,
  liberoOut,
  lineupCorrection,
  pr,
  scoreCorrection,
  setEnd,
  setStart,
  setterChange,
  sub,
  timeout,
} from './helpers';

const score = (us: number, them: number) => ({ us, them });

describe('replay — eventos antes y entre sets', () => {
  it('sin setStart, cualquier evento da SET_NOT_STARTED', () => {
    const s = replay(buildIndoorMatch([act('S', 'n1', '#'), timeout('us')], { firstServe: null }));
    expect(codes(s.diagnostics)).toEqual(['SET_NOT_STARTED', 'SET_NOT_STARTED']);
    expect(s.sets).toEqual([]);
    expect(s.servingSide).toBeNull();
    expect(s.rotation).toBeNull();
  });

  it('setStart con un set en juego da SET_IN_PROGRESS y se ignora', () => {
    const s = replay(buildIndoorMatch([act('S', 'n1', '#'), setStart(2, 'them')]));
    expect(codes(s.diagnostics)).toEqual(['SET_IN_PROGRESS']);
    expect(s.sets).toHaveLength(1);
    expect(s.currentSet?.score).toEqual(score(1, 0));
  });

  it('setStart con lineup inválido da INVALID_LINEUP y no inicia el set', () => {
    const bad: Lineup = ['n1', 'n1', 'n3', 'n4', 'n5', 'n6'];
    const s = replay(buildIndoorMatch([setStart(1, 'us', { lineup: bad })], { firstServe: null }));
    expect(codes(s.diagnostics)).toEqual(['INVALID_LINEUP']);
    expect(s.currentSet).toBeNull();
  });

  it('el segundo set reinicia marcador, cambios, tiempos, líbero y rally', () => {
    const s = replay(
      buildIndoorMatch([
        sub('n2', 'n8'),
        timeout('us'),
        liberoIn('n10', 'n5'),
        act('S', 'n1', '+'),
        setEnd(),
        setStart(2, 'them'),
      ]),
    );
    expect(s.sets[0]).toMatchObject({ finished: true, winner: null, score: score(0, 0) });
    expect(s.setsWon).toEqual(score(0, 0));
    expect(s.currentSet).toEqual({
      setNumber: 2,
      score: score(0, 0),
      winner: null,
      finished: false,
      subsUsed: 0,
      timeoutsUsed: score(0, 0),
    });
    expect(s.liberoOnCourt).toBeNull();
    expect(s.currentRally).toBeNull();
    expect(s.lineup).toEqual(['n1', 'n2', 'n3', 'n4', 'n5', 'n6']);
    // El rally abierto al cerrar el set queda sin ganador.
    expect(s.rallies[0]).toMatchObject({ winner: null, scoreAfter: null, endedBy: null });
  });

  it('setStart sin armador: rotación null', () => {
    const start = setStart(1, 'us');
    if (start.type !== 'setStart') throw new Error();
    const { setterId, ...noSetter } = start;
    expect(setterId).toBe('n1');
    const s = replay(buildIndoorMatch([noSetter], { firstServe: null }));
    expect(s.setterId).toBeNull();
    expect(s.rotation).toBeNull();
    const after = replay(buildIndoorMatch([noSetter, pr(), er()], { firstServe: null }));
    expect(after.rotation).toBeNull();
    expect(after.diagnostics).toEqual([]);
  });
});

describe('replay — setEnd manual', () => {
  it('gana quien va arriba', () => {
    const s = replay(buildIndoorMatch([scoreCorrection(10, 8), setEnd()]));
    expect(s.sets[0]).toMatchObject({ finished: true, winner: 'us' });
    expect(s.setsWon).toEqual(score(1, 0));
  });

  it('gana el rival si va arriba', () => {
    const s = replay(buildIndoorMatch([scoreCorrection(3, 8), setEnd()]));
    expect(s.sets[0]).toMatchObject({ finished: true, winner: 'them' });
  });
});

describe('replay — acciones inválidas y saque', () => {
  it('evaluación no permitida → INVALID_EVALUATION, ignorada', () => {
    const s = replay(buildIndoorMatch([act('E', 'n1', '/')]));
    expect(codes(s.diagnostics)).toEqual(['INVALID_EVALUATION']);
    expect(s.actions).toEqual([]);
    expect(s.rallies).toEqual([]);
  });

  it('tipo no permitido → INVALID_KIND, ignorada', () => {
    const s = replay(buildIndoorMatch([act('R', 'n2', '+', { kind: 'Q' })]));
    expect(codes(s.diagnostics)).toEqual(['INVALID_KIND']);
    expect(s.actions).toEqual([]);
  });

  it('tipo permitido se conserva', () => {
    const s = replay(
      buildIndoorMatch([act('S', 'n1', '+', { kind: 'Q', startZone: 1, endZone: 5 })]),
    );
    expect(s.actions[0]?.event).toMatchObject({ kind: 'Q', startZone: 1, endZone: 5 });
  });

  it('saque de otro jugador → WRONG_SERVER y no cambia el sacador', () => {
    const s = replay(buildIndoorMatch([act('S', 'n2', '+')]));
    expect(codes(s.diagnostics)).toEqual(['WRONG_SERVER']);
    expect(s.server).toBe('n1');
  });

  it('saque del jugador desconocido no da WRONG_SERVER', () => {
    const s = replay(buildIndoorMatch([act('S', null, '#')]));
    expect(s.diagnostics).toEqual([]);
    expect(s.currentSet?.score).toEqual(score(1, 0));
  });

  it('el rally abierto se expone como currentRally', () => {
    const s = replay(buildIndoorMatch([act('S', 'n1', '+'), act('D', 'n5', '+')]));
    expect(s.currentRally).toMatchObject({
      index: 1,
      winner: null,
      actionIds: [s.actions[0]?.event.id, s.actions[1]?.event.id],
    });
    expect(s.rallies).toHaveLength(1);
  });

  it('rally que empieza con E o A abre la posesión (K1 si sacaba el rival)', () => {
    const s = replay(
      buildIndoorMatch([act('A', 'n4', '+'), act('D', 'n5', '+'), act('A', 'n4', '#')], {
        firstServe: 'them',
      }),
    );
    expect(s.actions.map((a) => a.phase)).toEqual(['K1', null, 'K2']);
    expect(s.actions[0]?.receptionEvalBefore).toBeNull();
  });
});

describe('replay — cambios y armador', () => {
  it('el que entra ya está en cancha → PLAYER_ALREADY_ON_COURT', () => {
    const s = replay(buildIndoorMatch([sub('n2', 'n3')]));
    expect(codes(s.diagnostics)).toEqual(['PLAYER_ALREADY_ON_COURT']);
    expect(s.currentSet?.subsUsed).toBe(0);
  });

  it('cambio del jugador en P1 cambia el sacador', () => {
    const s = replay(buildIndoorMatch([sub('n1', 'n7')]));
    expect(s.server).toBe('n7');
  });

  it('setterChange a un jugador en cancha actualiza la rotación', () => {
    const s = replay(buildIndoorMatch([setterChange('n4')]));
    expect(s.setterId).toBe('n4');
    expect(s.rotation).toBe(4);
    expect(s.diagnostics).toEqual([]);
  });

  it('setterChange a un jugador fuera de cancha → SETTER_NOT_ON_COURT una vez', () => {
    const s = replay(buildIndoorMatch([setterChange('n7'), er(), pr(), er()]));
    expect(codes(s.diagnostics)).toEqual(['SETTER_NOT_ON_COURT']);
    // Sigue la última rotación conocida: 1 → 6 → 5 en dos rotaciones del equipo.
    expect(s.rotation).toBe(6);
  });

  it('armador fuera: la rotación baja en cada rotación del equipo y de 1 pasa a 6', () => {
    const s = replay(buildIndoorMatch([liberoIn('n10', 'n1'), pr(), er(), pr(), er()]));
    expect(codes(s.diagnostics).filter((c) => c === 'SETTER_NOT_ON_COURT')).toHaveLength(1);
    expect(s.rotation).toBe(5);
  });

  it('el aviso del armador se repite si vuelve y sale otra vez', () => {
    const s = replay(
      buildIndoorMatch([liberoIn('n10', 'n1'), liberoOut('n10'), liberoIn('n10', 'n1')]),
    );
    expect(codes(s.diagnostics)).toEqual([
      'SETTER_NOT_ON_COURT',
      'LIBERO_SERVING',
      'SETTER_NOT_ON_COURT',
      'LIBERO_SERVING',
    ]);
    expect(s.rotation).toBe(1);
  });

  it('setterChange de vuelta al armador en cancha limpia el aviso', () => {
    const s = replay(
      buildIndoorMatch([setterChange('n7'), setterChange('n1'), setterChange('n8')]),
    );
    expect(codes(s.diagnostics)).toEqual(['SETTER_NOT_ON_COURT', 'SETTER_NOT_ON_COURT']);
  });
});

describe('replay — líbero', () => {
  it('reemplazar a un delantero → LIBERO_FRONT_ROW (se aplica)', () => {
    const s = replay(buildIndoorMatch([liberoIn('n10', 'n3')]));
    expect(codes(s.diagnostics)).toEqual(['LIBERO_FRONT_ROW']);
    expect(s.lineup?.[2]).toBe('n10');
  });

  it('líbero ya en cancha → LIBERO_ALREADY_ON_COURT', () => {
    const s = replay(buildIndoorMatch([liberoIn('n10', 'n6'), liberoIn('n10', 'n5')]));
    expect(codes(s.diagnostics)).toEqual(['LIBERO_ALREADY_ON_COURT']);
  });

  it('reemplazado que no está en cancha → PLAYER_NOT_ON_COURT', () => {
    const s = replay(buildIndoorMatch([liberoIn('n10', 'n8')]));
    expect(codes(s.diagnostics)).toEqual(['PLAYER_NOT_ON_COURT']);
    expect(s.liberoOnCourt).toBeNull();
  });

  it('liberoOut devuelve al jugador recordado', () => {
    const s = replay(buildIndoorMatch([liberoIn('n10', 'n6'), liberoOut('n10')]));
    expect(s.lineup).toEqual(['n1', 'n2', 'n3', 'n4', 'n5', 'n6']);
    expect(s.liberoOnCourt).toBeNull();
    expect(s.diagnostics).toEqual([]);
  });

  it('liberoOut sin líbero en cancha → LIBERO_NOT_ON_COURT', () => {
    const s = replay(buildIndoorMatch([liberoOut('n10')]));
    expect(codes(s.diagnostics)).toEqual(['LIBERO_NOT_ON_COURT']);
  });

  it('cambiar al líbero por otro jugador lo saca del registro de líbero', () => {
    const s = replay(buildIndoorMatch([liberoIn('n10', 'n6'), sub('n10', 'n8')]));
    expect(s.liberoOnCourt).toBeNull();
    expect(s.lineup?.[5]).toBe('n8');
  });
});

describe('replay — tiempos y correcciones', () => {
  it('3.er tiempo del mismo lado → TIMEOUT_LIMIT_EXCEEDED', () => {
    const s = replay(
      buildIndoorMatch([timeout('us'), timeout('them'), timeout('us'), timeout('us')]),
    );
    expect(s.currentSet?.timeoutsUsed).toEqual(score(3, 1));
    expect(codes(s.diagnostics)).toEqual(['TIMEOUT_LIMIT_EXCEEDED']);
  });

  it('scoreCorrection inválido → INVALID_SCORE', () => {
    const s = replay(buildIndoorMatch([scoreCorrection(-1, 2), scoreCorrection(1.5, 0)]));
    expect(codes(s.diagnostics)).toEqual(['INVALID_SCORE', 'INVALID_SCORE']);
    expect(s.currentSet?.score).toEqual(score(0, 0));
  });

  it('scoreCorrection no rota ni cambia el saque', () => {
    const s = replay(buildIndoorMatch([scoreCorrection(5, 7)]));
    expect(s.servingSide).toBe('us');
    expect(s.lineup).toEqual(['n1', 'n2', 'n3', 'n4', 'n5', 'n6']);
  });

  it('lineupCorrection reemplaza el lineup y quién saca', () => {
    const lineup: Lineup = ['n2', 'n3', 'n4', 'n5', 'n6', 'n1'];
    const s = replay(buildIndoorMatch([lineupCorrection({ lineup, servingSide: 'them' })]));
    expect(s.lineup).toEqual(lineup);
    expect(s.rotation).toBe(6);
    expect(s.servingSide).toBe('them');
    expect(s.server).toBeNull();
  });

  it('lineupCorrection solo con servingSide', () => {
    const s = replay(
      buildIndoorMatch([lineupCorrection({ servingSide: 'us' })], { firstServe: 'them' }),
    );
    expect(s.servingSide).toBe('us');
    expect(s.server).toBe('n1');
  });

  it('lineupCorrection sin el líbero lo saca del registro', () => {
    const s = replay(
      buildIndoorMatch([
        liberoIn('n10', 'n6'),
        lineupCorrection({ lineup: ['n1', 'n2', 'n3', 'n4', 'n5', 'n6'] }),
      ]),
    );
    expect(s.liberoOnCourt).toBeNull();
  });

  it('lineupCorrection que conserva al líbero lo mantiene', () => {
    const s = replay(
      buildIndoorMatch([
        liberoIn('n10', 'n6'),
        lineupCorrection({ lineup: ['n1', 'n2', 'n3', 'n4', 'n5', 'n10'] }),
      ]),
    );
    expect(s.liberoOnCourt).toEqual({ liberoId: 'n10', replacedId: 'n6' });
  });

  it('lineupCorrection con ids repetidos → INVALID_LINEUP, ignorada', () => {
    const s = replay(
      buildIndoorMatch([
        lineupCorrection({ lineup: ['n1', 'n1', 'n3', 'n4', 'n5', 'n6'], servingSide: 'them' }),
      ]),
    );
    expect(codes(s.diagnostics)).toEqual(['INVALID_LINEUP']);
    expect(s.servingSide).toBe('us');
  });
});

describe('replay — modalidad', () => {
  it('playa todavía no está soportada (Fase 5)', () => {
    const beach: Match = { ...buildIndoorMatch([]), modality: 'beach' };
    expect(() => replay(beach)).toThrow(/Fase 5/);
  });
});
