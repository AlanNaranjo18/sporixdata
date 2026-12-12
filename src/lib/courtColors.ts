import type { Modality } from '@/domain/types';

/** Colores de la cancha según la modalidad: madera en piso y arena en playa. */
export interface CourtPalette {
  /** Degradado del fondo alrededor de la cancha (arriba, abajo). */
  outer: readonly [string, string];
  court: string;
  /** Zona de ataque, junto a la red: un tono más oscuro. */
  front: string;
  /** Vetas de la madera (solo piso). */
  grain: string | null;
  zoneText: string;
}

export const COURT_PALETTES: Record<Modality, CourtPalette> = {
  indoor: {
    outer: ['#3d86cf', '#2a6db3'],
    court: '#e8c48f',
    front: '#d9ab6b',
    grain: 'rgba(122, 80, 30, 0.10)',
    zoneText: '#6b4423',
  },
  beach: {
    outer: ['#9fd6f5', '#7cc3ec'],
    court: '#f1dfb2',
    front: '#e3c98a',
    grain: null,
    zoneText: '#7a5a34',
  },
};
