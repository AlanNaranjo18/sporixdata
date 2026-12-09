import { describe, expect, it } from 'vitest';
import { teamName } from './labels';

describe('nombre de nuestro equipo', () => {
  it('"Nosotros" si no hay nombre o está en blanco; si no, el nombre sin espacios sobrantes', () => {
    expect(teamName({})).toBe('Nosotros');
    expect(teamName({ teamName: '   ' })).toBe('Nosotros');
    expect(teamName({ teamName: ' Halcones ' })).toBe('Halcones');
  });
});
