import { useId } from 'react';
import type { ZoneMap } from '@/domain/reports/maps';
import type { Modality, Zone } from '@/domain/types';
import { COURT_PALETTES } from '@/lib/courtColors';
import { OUR_ZONES, THEIR_ZONES, zoneCell } from '@/features/scouting/courtGeometry';
import {
  DOT_ALPHA,
  DOT_RADIUS,
  dotsFor,
  heatPoints,
  mainArrows,
  THERMAL_TABLES,
} from '@/lib/thermal';

const CELL = 100;
const HALF = CELL * 3;
/** Margen alrededor de la cancha (fondo celeste). */
const PAD = 48;

const LINE = '#ffffff';

const center = (grid: Zone[][], zone: Zone, offsetX: number): [number, number] => {
  const [r, c] = zoneCell(grid, zone);
  return [offsetX + c * CELL + CELL / 2, r * CELL + CELL / 2];
};

const tableValues = (v: readonly number[]) => v.join(' ');

/**
 * Cancha horizontal en SVG (docs/03 §6): nosotros a la izquierda, rival a la derecha. El calor va en
 * la cancha de destino y las trayectorias son curvas inicio → destino. Normal: de nuestra cancha a la
 * rival (saque y ataque); `rival`: ataques del rival, de su cancha a la nuestra (docs/01 §12).
 */
export function CourtMap({
  map,
  color,
  rival = false,
  modality = 'beach',
}: {
  map: ZoneMap;
  color: string;
  rival?: boolean;
  modality?: Modality;
}) {
  const uid = useId().replace(/:/g, '');
  const palette = COURT_PALETTES[modality];
  const source = rival ? { grid: THEIR_ZONES, x0: HALF } : { grid: OUR_ZONES, x0: 0 };
  const target = rival ? { grid: OUR_ZONES, x0: 0 } : { grid: THEIR_ZONES, x0: HALF };
  const dir = rival ? -1 : 1;
  const where = rival ? 'Dónde nos atacaron en nuestra cancha' : 'Destinos en la cancha rival';
  const dots = (count: number) => dotsFor(count, map.maxHeat);
  const arrows = mainArrows(map.arrows);
  const maxArrow = Math.max(1, ...map.arrows.map((a) => a.count));
  const summary = Object.entries(map.heat)
    .filter(([, count]) => count > 0)
    .map(([zone, count]) => `zona ${zone}: ${count}`)
    .join(', ');

  return (
    <svg
      viewBox={`${-PAD} ${-PAD} ${HALF * 2 + PAD * 2} ${HALF + PAD * 2}`}
      className="w-full overflow-hidden rounded-2xl"
      role="img"
      aria-label={`${where}: ${summary || 'sin datos'}`}
    >
      <defs>
        <linearGradient id={`${uid}-bg`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={palette.outer[0]} />
          <stop offset="100%" stopColor={palette.outer[1]} />
        </linearGradient>
        {palette.grain && (
          <pattern id={`${uid}-grain`} width="600" height="24" patternUnits="userSpaceOnUse">
            <line x1="0" y1="0.5" x2="600" y2="0.5" stroke={palette.grain} strokeWidth="1" />
            <line x1="137" y1="0" x2="137" y2="12" stroke={palette.grain} strokeWidth="1" />
            <line x1="412" y1="12" x2="412" y2="24" stroke={palette.grain} strokeWidth="1" />
          </pattern>
        )}
        <filter
          id={`${uid}-thermal`}
          x="-20%"
          y="-20%"
          width="140%"
          height="140%"
          colorInterpolationFilters="sRGB"
        >
          <feGaussianBlur in="SourceAlpha" stdDeviation="14" />
          <feColorMatrix values="0 0 0 1 0  0 0 0 1 0  0 0 0 1 0  0 0 0 1 0" />
          <feComponentTransfer>
            <feFuncR type="table" tableValues={tableValues(THERMAL_TABLES.r)} />
            <feFuncG type="table" tableValues={tableValues(THERMAL_TABLES.g)} />
            <feFuncB type="table" tableValues={tableValues(THERMAL_TABLES.b)} />
            <feFuncA type="table" tableValues={tableValues(THERMAL_TABLES.a)} />
          </feComponentTransfer>
        </filter>
        <clipPath id={`${uid}-rival`}>
          <rect x={target.x0} y={0} width={HALF} height={HALF} />
        </clipPath>
        <marker
          id={`${uid}-head`}
          viewBox="0 0 10 10"
          refX="6"
          refY="5"
          markerWidth="22"
          markerHeight="22"
          markerUnits="userSpaceOnUse"
          orient="auto-start-reverse"
        >
          <path d="M0,0 L10,5 L0,10 L2.5,5 z" fill={color} />
        </marker>
      </defs>

      {/* Fondo y cancha */}
      <rect
        x={-PAD}
        y={-PAD}
        width={HALF * 2 + PAD * 2}
        height={HALF + PAD * 2}
        fill={`url(#${uid}-bg)`}
      />
      <rect x={0} y={0} width={HALF * 2} height={HALF} fill={palette.court} />
      {/* Zona de ataque (junto a la red), un tono más oscuro */}
      <rect x={HALF - CELL} y={0} width={CELL * 2} height={HALF} fill={palette.front} />
      {palette.grain && (
        <rect x={0} y={0} width={HALF * 2} height={HALF} fill={`url(#${uid}-grain)`} />
      )}

      {source.grid.map((row, r) =>
        row.map((zone, c) => (
          <text
            key={`o${zone}`}
            x={source.x0 + c * CELL + CELL / 2}
            y={r * CELL + CELL / 2 + 6}
            textAnchor="middle"
            fontSize={17}
            fill={palette.zoneText}
            opacity={0.8}
          >
            Z{zone}
          </text>
        )),
      )}

      {/* Líneas: rejilla de zonas, línea de 3 m, contorno */}
      {[1, 2].map((i) => (
        <g key={`grid${i}`} stroke={LINE} strokeWidth={2} strokeOpacity={0.75}>
          <line x1={0} y1={i * CELL} x2={HALF * 2} y2={i * CELL} />
        </g>
      ))}
      <g stroke={LINE} strokeWidth={2} strokeOpacity={0.75}>
        <line x1={CELL} y1={0} x2={CELL} y2={HALF} />
        <line x1={HALF + CELL * 2} y1={0} x2={HALF + CELL * 2} y2={HALF} />
      </g>
      {[HALF - CELL, HALF + CELL].map((x) => (
        <g key={`3m${x}`}>
          <line x1={x} y1={0} x2={x} y2={HALF} stroke={LINE} strokeWidth={4} />
          <line
            x1={x}
            y1={-PAD + 6}
            x2={x}
            y2={-4}
            stroke={LINE}
            strokeWidth={4}
            strokeDasharray="10 8"
          />
          <line
            x1={x}
            y1={HALF + 4}
            x2={x}
            y2={HALF + PAD - 6}
            stroke={LINE}
            strokeWidth={4}
            strokeDasharray="10 8"
          />
        </g>
      ))}
      <rect x={0} y={0} width={HALF * 2} height={HALF} fill="none" stroke={LINE} strokeWidth={5} />

      {/* Mapa térmico sobre la cancha de destino */}
      <g clipPath={`url(#${uid}-rival)`} filter={`url(#${uid}-thermal)`}>
        {target.grid.map((row, r) =>
          row.map((zone, c) =>
            heatPoints(
              target.x0 + c * CELL + CELL / 2,
              r * CELL + CELL / 2,
              dots(map.heat[zone]),
              zone,
            ).map(([x, y], k) => (
              <circle key={`h${zone}-${k}`} cx={x} cy={y} r={DOT_RADIUS} fillOpacity={DOT_ALPHA} />
            )),
          ),
        )}
      </g>

      {/* Zonas de destino (el conteo va en el título de cada zona y en el resumen) */}
      {target.grid.map((row, r) =>
        row.map((zone, c) => {
          const count = map.heat[zone];
          const x = target.x0 + c * CELL + CELL / 2;
          const y = r * CELL + CELL / 2;
          return (
            <g key={`t${zone}`} data-testid={`heat-${zone}`} data-count={count}>
              <title>{`Zona ${zone}: ${count}`}</title>
              <text
                x={x}
                y={y + 6}
                textAnchor="middle"
                fontSize={17}
                fill={palette.zoneText}
                stroke="#fff"
                strokeOpacity={0.55}
                strokeWidth={3}
                paintOrder="stroke"
              >
                Z{zone}
              </text>
            </g>
          );
        }),
      )}

      {/* Red con postes */}
      <line
        x1={HALF}
        y1={-PAD + 10}
        x2={HALF}
        y2={HALF + PAD - 10}
        stroke="#0a1f3a"
        strokeWidth={9}
      />
      <line x1={HALF} y1={-PAD + 10} x2={HALF} y2={HALF + PAD - 10} stroke="#fff" strokeWidth={5} />
      <circle cx={HALF} cy={-PAD + 10} r={7} fill="#334155" />
      <circle cx={HALF} cy={HALF + PAD - 10} r={7} fill="#334155" />

      {/* Trayectorias: curvas con degradado (tenue al salir, intenso al llegar) */}
      {arrows.map((a) => {
        const [x1, y1] = center(source.grid, a.from, source.x0);
        const [x2, y2] = center(target.grid, a.to, target.x0);
        const tx = x2 - 16 * dir;
        const ty = y2 - 8;
        const cx = (x1 + x2) / 2;
        const cy = Math.min(y1, y2) - 70;
        const gradId = `${uid}-g${a.from}-${a.to}`;
        const width = 3 + (6 * a.count) / maxArrow;
        return (
          <g key={`${a.from}-${a.to}`}>
            <linearGradient
              id={gradId}
              gradientUnits="userSpaceOnUse"
              x1={x1}
              y1={y1}
              x2={tx}
              y2={ty}
            >
              <stop offset="0%" stopColor={color} stopOpacity={0.25} />
              <stop offset="100%" stopColor={color} stopOpacity={0.95} />
            </linearGradient>
            <path
              d={`M${x1},${y1} Q${cx},${cy} ${tx},${ty}`}
              fill="none"
              stroke="#ffffff"
              strokeOpacity={0.35}
              strokeWidth={width + 4}
              strokeLinecap="round"
            />
            <path
              d={`M${x1},${y1} Q${cx},${cy} ${tx},${ty}`}
              fill="none"
              stroke={`url(#${gradId})`}
              strokeWidth={width}
              strokeLinecap="round"
              markerEnd={`url(#${uid}-head)`}
            >
              <title>{`Zona ${a.from} → zona ${a.to}: ${a.count}`}</title>
            </path>
          </g>
        );
      })}
    </svg>
  );
}
