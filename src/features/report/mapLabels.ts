import type { Zone } from '@/domain/types';

/** `rival`: ataques del rival que nos hicieron punto (docs/01 §12). */
export type MapSkill = 'S' | 'A' | 'rival';
export const SKILL_OPTIONS: { value: MapSkill; label: string }[] = [
  { value: 'A', label: 'Ataque' },
  { value: 'S', label: 'Saque' },
  { value: 'rival', label: 'Ataque rival' },
];
export const MAP_COLORS: Record<MapSkill, string> = {
  A: '#ef4444',
  S: '#0b74de',
  rival: '#0a1f3a',
};
export const MAP_LABELS: Record<MapSkill, string> = {
  A: 'Ataque',
  S: 'Saque',
  rival: 'Ataque rival',
};

/** Nombre del atacante rival según la zona desde donde atacó (docs/01 §12). */
export function attackerLabel(zone: Zone | null): string {
  if (zone === null) return 'Sin zona';
  if (zone === 4) return 'Punta (Z4)';
  if (zone === 3) return 'Central (Z3)';
  if (zone === 2) return 'Opuesto (Z2)';
  return `Zaguero (Z${zone})`;
}
