import { CircleX, Flame, Scale, ShieldCheck, Trophy, Zap, type LucideIcon } from 'lucide-react';

/** Ícono de cada cifra principal: el mismo en Estadísticas y en la ficha del jugador. */
const STAT_ICONS = {
  points: Trophy,
  balance: Scale,
  attack: Flame,
  reception: ShieldCheck,
  serve: Zap,
  errors: CircleX,
} satisfies Record<string, LucideIcon>;

export type StatIconKey = keyof typeof STAT_ICONS;

export function StatIcon({
  name,
  className = 'size-4',
}: {
  name: StatIconKey;
  className?: string;
}) {
  const Icon = STAT_ICONS[name];
  return <Icon aria-hidden="true" className={`shrink-0 ${className}`} />;
}
