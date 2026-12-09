// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { parseCode } from '../codeParser';
import { buildIndoorMatch } from './helpers';

const match = buildIndoorMatch([]);

describe('E11 — Código rápido', () => {
  it.each([
    ['4A#48', { playerId: 'n4', skill: 'A', evaluation: '#', startZone: 4, endZone: 8 }],
    ['5SQ+1', { playerId: 'n5', skill: 'S', kind: 'Q', evaluation: '+', startZone: 1 }],
    ['4a#', { playerId: 'n4', skill: 'A', evaluation: '#' }],
    ['00R+', { playerId: null, skill: 'R', evaluation: '+' }],
  ])('%s', (input, expected) => {
    expect(parseCode(input, match)).toEqual({ ok: true, command: { type: 'action', ...expected } });
  });

  it.each([
    ['er', { type: 'opponentError' }],
    ['pr', { type: 'opponentPoint', how: 'other' }],
    ['pra', { type: 'opponentPoint', how: 'attack' }],
    ['prs', { type: 'opponentPoint', how: 'serve' }],
    ['prb', { type: 'opponentPoint', how: 'block' }],
    ['u', { type: 'undo' }],
    [' PRA ', { type: 'opponentPoint', how: 'attack' }],
  ])('comando %s', (input, command) => {
    expect(parseCode(input, match)).toEqual({ ok: true, command });
  });

  it.each([
    ['4X#', /fundamento inválido/i],
    ['4RQ#', /el tipo Q no está permitido para Recepción/i],
    ['4E/', /la evaluación \/ no está permitida para Armado/i],
    ['4R#0', /zona inválida/i],
    ['99A#', /el número 99 no está en la plantilla/i],
  ])('%s → error', (input, message) => {
    const result = parseCode(input, match);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error).toMatch(message);
  });
});

describe('codeParser — otros casos', () => {
  it.each([
    ['', /vacío/i],
    ['A#', /número del jugador/i],
    ['4', /falta el fundamento/i],
    ['4A', /falta la evaluación/i],
    ['4AX', /evaluación inválida/i],
    ['4AZ#', /evaluación inválida/i],
    ['4A#123', /zona inválida/i],
    ['4A#4x', /zona inválida/i],
  ])('%j → error', (input, message) => {
    const result = parseCode(input, match);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error).toMatch(message);
  });

  it('número de un dígito 0 es la camiseta 0, no el desconocido', () => {
    const withZero = {
      ...match,
      players: [...match.players, { id: 'n0', number: 0, name: 'Cero', role: 'U' as const }],
    };
    expect(parseCode('0D+', withZero)).toEqual({
      ok: true,
      command: { type: 'action', playerId: 'n0', skill: 'D', evaluation: '+' },
    });
  });

  it('en playa el error dice "pareja"', () => {
    const beach = { ...match, modality: 'beach' as const };
    const result = parseCode('9A#', beach);
    expect(result).toEqual({ ok: false, error: 'El número 9 no está en la pareja' });
  });

  it('acepta tipos de ataque', () => {
    expect(
      parseCode('12aq-', {
        ...match,
        players: [...match.players, { id: 'n12', number: 12, name: 'Doce', role: 'OH' }],
      }),
    ).toEqual({
      ok: true,
      command: { type: 'action', playerId: 'n12', skill: 'A', kind: 'Q', evaluation: '-' },
    });
  });
});
