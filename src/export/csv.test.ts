// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { replay } from '@/domain/replay';
import { e10Events } from '@/domain/__tests__/fixtures';
import { act, buildIndoorMatch, er } from '@/domain/__tests__/helpers';
import { BOM, buildCsv, CSV_COLUMNS, csvCell, csvFilename, localTime } from './csv';

describe('CSV (docs/02 §5)', () => {
  it('E10: BOM, encabezado, una fila por acción y por punto del rival', () => {
    const match = buildIndoorMatch(e10Events());
    const csv = buildCsv(match, replay(match));
    expect(csv.startsWith(BOM)).toBe(true);
    const lines = csv.slice(1).trimEnd().split('\r\n');
    expect(lines[0]).toBe(CSV_COLUMNS.join(';'));
    expect(lines).toHaveLength(1 + 22 + 1);
    // R1: ataque punto de n4 (K2), con 0–0 antes.
    expect(lines[4]?.split(';')).toEqual([
      '2026-12-08',
      'Rival',
      'piso',
      '1',
      '1',
      '0',
      '0',
      'nosotros',
      '4',
      'Cuatro',
      'A',
      '',
      '#',
      '',
      '',
      'K2',
      '',
      '1',
      '1',
      'nosotros',
      expect.any(String),
    ]);
    // R7: ataque K1 con recepción previa '-'.
    expect(
      lines
        .find((l) => l.includes(';A;;+;'))
        ?.split(';')
        .slice(15, 18),
    ).toEqual(['K1', '-', '6']);
    // R8: punto del rival por ataque, marcador 4–3 antes.
    expect(lines.at(-1)?.split(';').slice(3, 20)).toEqual([
      '1',
      '8',
      '4',
      '3',
      'nosotros',
      '',
      '',
      'PUNTO_RIVAL',
      'ataque',
      '',
      '',
      '',
      '',
      '',
      '5',
      '3',
      'rival',
    ]);
  });

  it('error del rival y jugador desconocido', () => {
    const match = buildIndoorMatch([act('S', null, '+'), er()]);
    const lines = buildCsv(match, replay(match)).trimEnd().split('\r\n');
    expect(lines[1]?.split(';').slice(8, 10)).toEqual(['', 'Desconocido']);
    expect(lines[2]?.split(';').slice(3, 12)).toEqual([
      '1',
      '1',
      '0',
      '0',
      'nosotros',
      '',
      '',
      'ERROR_RIVAL',
      '',
    ]);
    expect(lines[2]?.split(';')[19]).toBe('nosotros');
  });

  it('omite eventos que el replay ignoró', () => {
    const match = buildIndoorMatch([er()], { firstServe: null });
    expect(buildCsv(match, replay(match)).trimEnd().split('\r\n')).toHaveLength(1);
  });

  it('celdas: comillas, punto y coma y coma decimal', () => {
    expect(csvCell('Tigres; "B"')).toBe('"Tigres; ""B"""');
    expect(csvCell(0.5)).toBe('0,5');
    expect(csvCell(null)).toBe('');
    expect(csvCell(undefined)).toBe('');
  });

  it('nombre del archivo sin acentos ni espacios', () => {
    const match = buildIndoorMatch([]);
    expect(csvFilename({ ...match, opponentName: 'Águilas de Bogotá' })).toBe(
      'sporixdata-2026-12-08-aguilas-de-bogota.csv',
    );
    expect(csvFilename({ ...match, opponentName: '***' })).toBe('sporixdata-2026-12-08.csv');
  });

  it('hora local', () => {
    expect(localTime('no es fecha')).toBe('');
    expect(localTime('2026-12-08T12:34:56.000Z')).toMatch(/^\d{2}:\d{2}:\d{2}$/);
  });
});
