import type { MatchEvent } from '../types';
import { act, pr } from './helpers';

/** E10 — set de referencia para los reportes (`firstServe 'us'`), agrupado por rally. */
export function e10Rallies(): MatchEvent[][] {
  return [
    [act('S', 'n1', '-'), act('D', 'n6', '+'), act('E', 'n1', '#'), act('A', 'n4', '#')],
    [act('S', 'n1', '=')],
    [act('R', 'n2', '#'), act('E', 'n1', '#'), act('A', 'n3', '#')],
    [act('S', 'n2', '+'), act('B', 'n4', '#')],
    [act('S', 'n2', '!'), act('D', 'n5', '-'), act('A', 'n2', '=')],
    [act('R', 'n5', '+'), act('E', 'n1', '+'), act('A', 'n4', '/')],
    [
      act('R', 'n2', '-'),
      act('E', 'n1', '-'),
      act('A', 'n4', '+'),
      act('D', 'n6', '!'),
      act('E', 'n1', '#'),
      act('A', 'n3', '#'),
    ],
    [pr('attack')],
  ];
}

export const e10Events = (): MatchEvent[] => e10Rallies().flat();
