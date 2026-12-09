import { describe, expect, it } from 'vitest';
import type { Match } from '@/domain/types';
import { pdfFilename } from './filename';

const match = (opponentName: string): Match => ({
  id: 'm',
  schemaVersion: 1,
  modality: 'indoor',
  date: '2026-12-09',
  opponentName,
  competition: '',
  setPoints: 25,
  players: [],
  events: [],
  createdAt: '',
  updatedAt: '',
});

describe('pdfFilename', () => {
  it('fecha y rival sin acentos ni símbolos', () => {
    expect(pdfFilename(match('Tigres del Ñuñoa!'))).toBe('sporixdata-2026-12-09-tigres-del-nunoa');
  });
  it('sin rival, solo la fecha', () => {
    expect(pdfFilename(match('¡¡'))).toBe('sporixdata-2026-12-09');
  });
});
