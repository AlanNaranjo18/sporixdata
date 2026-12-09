import type { ZoneMap } from '@/domain/reports/maps';
import type { Zone } from '@/domain/types';
import { OUR_ZONES, THEIR_ZONES, zoneCell } from '@/features/scouting/courtGeometry';

const CELL = 100;
const HALF = CELL * 3;

const center = (grid: Zone[][], zone: Zone, offsetX: number): [number, number] => {
  const [r, c] = zoneCell(grid, zone);
  return [offsetX + c * CELL + CELL / 2, r * CELL + CELL / 2];
};

/**
 * Cancha horizontal en SVG (docs/03 §6): nosotros a la izquierda con las zonas de inicio, rival a la
 * derecha con el mapa de calor por zona de fin, y flechas inicio → fin.
 */
export function CourtMap({ map, color }: { map: ZoneMap; color: string }) {
  const maxArrow = Math.max(1, ...map.arrows.map((a) => a.count));
  const summary = Object.entries(map.heat)
    .filter(([, count]) => count > 0)
    .map(([zone, count]) => `zona ${zone}: ${count}`)
    .join(', ');
  return (
    <svg
      viewBox={`-10 -10 ${HALF * 2 + 20} ${HALF + 20}`}
      className="w-full"
      role="img"
      aria-label={`Destinos en la cancha rival: ${summary || 'sin datos'}`}
    >
      <defs>
        <marker
          id="arrowhead"
          viewBox="0 0 10 10"
          refX="8"
          refY="5"
          markerWidth="16"
          markerHeight="16"
          markerUnits="userSpaceOnUse"
          orient="auto-start-reverse"
        >
          <path d="M0,0 L10,5 L0,10 z" fill={color} />
        </marker>
      </defs>
      <rect x={0} y={0} width={HALF} height={HALF} fill="#fed7aa" opacity={0.6} />
      <rect x={HALF} y={0} width={HALF} height={HALF} fill="#ffedd5" opacity={0.7} />
      {OUR_ZONES.map((row, r) =>
        row.map((zone, c) => (
          <g key={`o${zone}`}>
            <rect
              x={c * CELL}
              y={r * CELL}
              width={CELL}
              height={CELL}
              fill="none"
              stroke="#fff"
              strokeWidth={2}
            />
            <text x={c * CELL + 8} y={r * CELL + 20} fontSize={14} fill="#94a3b8">
              Z{zone}
            </text>
          </g>
        )),
      )}
      {THEIR_ZONES.map((row, r) =>
        row.map((zone, c) => {
          const count = map.heat[zone];
          const intensity = map.maxHeat === 0 ? 0 : count / map.maxHeat;
          return (
            <g key={`t${zone}`} data-testid={`heat-${zone}`} data-count={count}>
              <rect
                x={HALF + c * CELL}
                y={r * CELL}
                width={CELL}
                height={CELL}
                fill="#dc2626"
                fillOpacity={count === 0 ? 0 : 0.15 + 0.65 * intensity}
                stroke="#fff"
                strokeWidth={2}
              />
              <text x={HALF + c * CELL + 8} y={r * CELL + 20} fontSize={14} fill="#64748b">
                Z{zone}
              </text>
              {count > 0 && (
                <text
                  x={HALF + c * CELL + CELL - 10}
                  y={r * CELL + CELL - 10}
                  textAnchor="end"
                  fontSize={26}
                  fontWeight={700}
                  fill={intensity > 0.6 ? '#fff' : '#7f1d1d'}
                >
                  {count}
                </text>
              )}
            </g>
          );
        }),
      )}
      <rect
        x={0}
        y={0}
        width={HALF * 2}
        height={HALF}
        fill="none"
        stroke="#334155"
        strokeWidth={3}
      />
      <line x1={HALF} y1={-8} x2={HALF} y2={HALF + 8} stroke="#334155" strokeWidth={6} />
      {map.arrows.map((a) => {
        const [x1, y1] = center(OUR_ZONES, a.from, 0);
        const [x2, y2] = center(THEIR_ZONES, a.to, HALF);
        // Termina un poco antes del centro para no tapar la celda de destino.
        const tx = x2 - 14;
        const ty = y2 - 6;
        const cx = (x1 + x2) / 2;
        const cy = Math.min(y1, y2) - 60;
        return (
          <path
            key={`${a.from}-${a.to}`}
            d={`M${x1},${y1} Q${cx},${cy} ${tx},${ty}`}
            fill="none"
            stroke={color}
            strokeOpacity={0.75}
            strokeWidth={2 + (6 * a.count) / maxArrow}
            strokeLinecap="round"
            markerEnd="url(#arrowhead)"
          >
            <title>{`Zona ${a.from} → zona ${a.to}: ${a.count}`}</title>
          </path>
        );
      })}
    </svg>
  );
}
