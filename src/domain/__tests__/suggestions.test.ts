// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { replay } from '../replay';
import { suggestNext } from '../suggestions';
import type { Evaluation, Match, MatchEvent, Skill } from '../types';
import { act, buildIndoorMatch, liberoIn, scoreCorrection, setEnd, sub } from './helpers';

const suggest = (match: Match) => suggestNext(replay(match), match);
const after = (
  skill: Skill,
  evaluation: Evaluation,
  firstServe: 'us' | 'them' = 'us',
  pre: MatchEvent[] = [],
) =>
  suggest(
    buildIndoorMatch([...pre, act(skill, skill === 'S' ? 'n1' : 'n2', evaluation)], { firstServe }),
  );

describe('suggestNext (piso, docs/03 §4)', () => {
  it('rally nuevo y sacamos → S con el sacador', () => {
    expect(suggest(buildIndoorMatch([]))).toEqual({ skill: 'S', playerId: 'n1' });
    expect(suggest(buildIndoorMatch([act('S', 'n1', '#')]))).toEqual({
      skill: 'S',
      playerId: 'n1',
    });
  });

  it('rally nuevo y saca el rival → R sin jugador', () => {
    expect(suggest(buildIndoorMatch([], { firstServe: 'them' }))).toEqual({
      skill: 'R',
      playerId: null,
    });
  });

  it('después de S que no cerró el rally → D', () => {
    expect(after('S', '+')).toEqual({ skill: 'D', playerId: null });
  });

  it.each(['#', '+', '!', '-'] as const)('después de R %s → E con el armador', (ev) => {
    expect(after('R', ev, 'them')).toEqual({ skill: 'E', playerId: 'n1' });
  });

  it('después de R / → D', () => {
    expect(after('R', '/', 'them')).toEqual({ skill: 'D', playerId: null });
  });

  it('después de E → A', () => {
    expect(after('E', '+', 'them')).toEqual({ skill: 'A', playerId: null });
  });

  it.each(['+', '-', '!'] as const)('después de A %s → D', (ev) => {
    expect(after('A', ev, 'them')).toEqual({ skill: 'D', playerId: null });
  });

  it('después de B que no cierra → D', () => {
    expect(after('B', '+', 'them')).toEqual({ skill: 'D', playerId: null });
  });

  it.each(['D', 'F'] as const)('después de %s (no /) → E con el armador', (skill) => {
    expect(after(skill, '+', 'them')).toEqual({ skill: 'E', playerId: 'n1' });
  });

  it.each(['D', 'F'] as const)('después de %s / → D', (skill) => {
    expect(after(skill, '/', 'them')).toEqual({ skill: 'D', playerId: null });
  });

  it('si el armador no está en cancha, E sin jugador', () => {
    const s = suggest(
      buildIndoorMatch([liberoIn('n10', 'n1'), act('S', 'n10', '+'), act('D', 'n2', '+')]),
    );
    expect(s).toEqual({ skill: 'E', playerId: null });
  });

  it('el armador rastreado tras un cambio', () => {
    expect(after('D', '+', 'them', [sub('n1', 'n7')])).toEqual({ skill: 'E', playerId: 'n7' });
  });

  it('sin set en juego → null', () => {
    expect(suggest(buildIndoorMatch([], { firstServe: null }))).toBeNull();
    expect(suggest(buildIndoorMatch([scoreCorrection(3, 1), setEnd()]))).toBeNull();
  });
});
