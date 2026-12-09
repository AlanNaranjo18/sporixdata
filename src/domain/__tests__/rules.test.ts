// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { isSetOver, opp, pointFor, pointTypeFor, setTarget } from '../rules/common';
import { isValidLineup, previousRotation, rotate, rotationOf } from '../rules/indoor';
import { buildIndoorMatch, setStart, sub, timeout } from './helpers';

describe('rules/common', () => {
  it('opp', () => {
    expect(opp('us')).toBe('them');
    expect(opp('them')).toBe('us');
  });

  it('eventos que no dan punto', () => {
    for (const e of [setStart(1, 'us'), sub('n1', 'n7'), timeout('us')]) {
      expect(pointFor(e)).toBeNull();
      expect(pointTypeFor(e)).toBeNull();
    }
  });

  it('setTarget: piso 25/21 y 5.º set a 15; playa 21 y 3.º a 15', () => {
    const indoor = buildIndoorMatch([]);
    expect(setTarget(indoor, 1)).toBe(25);
    expect(setTarget({ ...indoor, setPoints: 21 }, 4)).toBe(21);
    expect(setTarget(indoor, 5)).toBe(15);
    const beach = { ...indoor, modality: 'beach' as const };
    expect(setTarget(beach, 2)).toBe(21);
    expect(setTarget(beach, 3)).toBe(15);
  });

  it('isSetOver', () => {
    expect(isSetOver({ us: 25, them: 24 }, 25)).toBeNull();
    expect(isSetOver({ us: 23, them: 25 }, 25)).toBe('them');
    expect(isSetOver({ us: 30, them: 28 }, 25)).toBe('us');
  });
});

describe('rules/indoor', () => {
  it('rotate, rotationOf, previousRotation, isValidLineup', () => {
    expect(rotate(['a', 'b', 'c', 'd', 'e', 'f'])).toEqual(['b', 'c', 'd', 'e', 'f', 'a']);
    expect(rotationOf(['a', 'b', 'c', 'd', 'e', 'f'], 'c')).toBe(3);
    expect(rotationOf(['a', 'b', 'c', 'd', 'e', 'f'], null)).toBeNull();
    expect(rotationOf(['a', 'b', 'c', 'd', 'e', 'f'], 'z')).toBeNull();
    expect(previousRotation(1)).toBe(6);
    expect(previousRotation(4)).toBe(3);
    expect(isValidLineup(undefined)).toBe(false);
    expect(isValidLineup(['a', 'b'])).toBe(false);
  });
});
