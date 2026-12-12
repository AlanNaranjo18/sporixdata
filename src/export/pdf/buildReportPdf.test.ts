// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { e10Events } from '@/domain/__tests__/fixtures';
import { act, buildBeachMatch, beachSetStart, buildIndoorMatch } from '@/domain/__tests__/helpers';
import { replay } from '@/domain/replay';
import { buildReportDoc, buildReportPdf, pdfSafe } from './buildReportPdf';

const indoor = buildIndoorMatch(e10Events());
const indoorState = replay(indoor);

describe('PDF del reporte', () => {
  it('portada, estadísticas (2 páginas + evolución), tres mapas y una página por jugador con acciones', async () => {
    const doc = await buildReportDoc(indoor, indoorState, {
      parts: ['stats', 'attack', 'serve', 'rival', 'players'],
      setNumber: null,
    });
    const withActions = new Set(indoorState.actions.map((a) => a.event.playerId)).size;
    expect(doc.getNumberOfPages()).toBe(1 + 3 + 3 + withActions);
  });

  it('portada y solo las secciones elegidas', async () => {
    const doc = await buildReportDoc(indoor, indoorState, { parts: ['attack'], setNumber: 1 });
    expect(doc.getNumberOfPages()).toBe(1 + 1);
  });

  it('archivo PDF válido con los datos del partido', async () => {
    const blob = await buildReportPdf(indoor, indoorState, { parts: ['stats'], setNumber: null });
    expect(blob.type).toBe('application/pdf');
    const bytes = new Uint8Array(await blob.arrayBuffer());
    expect(new TextDecoder('latin1').decode(bytes.slice(0, 5))).toBe('%PDF-');
  });

  it('playa: sacadores en lugar de rotaciones', async () => {
    const beach = buildBeachMatch([
      beachSetStart(1, 'us'),
      act('S', 'n2', '#'),
      act('S', 'n2', '='),
    ]);
    const doc = await buildReportDoc(beach, replay(beach), {
      parts: ['stats', 'players'],
      setNumber: null,
    });
    expect(doc.getNumberOfPages()).toBe(1 + 3 + 1);
  });

  it('cambia los caracteres que Helvetica no tiene', () => {
    expect(pdfSafe('Set 1: 25–18 · Puntos − errores → ok…')).toBe(
      'Set 1: 25-18 · Puntos - errores > ok...',
    );
    expect(pdfSafe('Recepción Ñ ¿ ¡ 67 %')).toBe('Recepción Ñ ¿ ¡ 67 %');
    expect(pdfSafe('⬇ PDF')).toBe(' PDF');
  });
});
