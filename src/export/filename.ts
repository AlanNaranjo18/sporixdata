import type { Match } from '@/domain/types';

/**
 * Nombre del PDF del reporte: `sporixdata-AAAA-MM-DD-rival`, sin acentos ni símbolos.
 * Va sin extensión: es el título del documento y el navegador agrega `.pdf` al guardar.
 */
export function pdfFilename(match: Match): string {
  const slug = match.opponentName
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
  return `sporixdata-${match.date}${slug ? `-${slug}` : ''}`;
}
