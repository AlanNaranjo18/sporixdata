import { useId } from 'react';
import type { ZoneMap } from '@/domain/reports/maps';
import type { Zone } from '@/domain/types';
import { OUR_ZONES, THEIR_ZONES, zoneCell } from '@/features/scouting/courtGeometry';

const CELL = 100;
const HALF = CELL * 3;
/** Margen alrededor de la cancha (fondo celeste). */
const PAD = 48;

const SAND = '#efc394';
const SAND_FRONT = '#e5ad78';
const LINE = '#ffffff';

const center = (grid: Zone[][], zone: Zone, offsetX: number): [number, number] => {
  const [r, c] = zoneCell(grid, zone);
  return [offsetX + c * CELL + CELL / 2, r * CELL + CELL / 2];
};

/**
 * Mapa térmico: cada acción es un punto difuminado; donde se acumulan, la densidad sube y el filtro la
 * tiñe de azul (poco) → amarillo → naranja → rojo (mucho). Las tablas recorren la densidad de 0 a 1.
 */
const THERMAL = {
  r: '0.55 0.58 0.99 0.98 0.93 0.80',
  g: '0.75 0.80 0.86 0.55 0.18 0.08',
  b: '0.95 0.98 0.20 0.10 0.10 0.10',
  a: '0 0.5 0.82 0.9 0.93 0.95',
};
/** Ángulo áureo: reparte los puntos de una zona en espiral, sin azar (la imagen es estable). */
const GOLDEN = 2.399963;
/** Puntos que dibuja la zona más caliente; con opacidad DOT_ALPHA, al sumarse llegan al rojo. */
const HEAT_DOTS = 7;
const DOT_ALPHA = 0.42;
/** Trayectorias que se dibujan como máximo (las más frecuentes). */
const MAX_ARROWS = 8;

/** Puntos de calor de una zona: `count` posiciones alrededor del centro. */
function heatPoints(cx: number, cy: number, count: number, seed: number): [number, number][] {
  return Array.from({ length: count }, (_, k) => {
    const angle = seed * 1.7 + k * GOLDEN;
    const radius = Math.min(34, 13 * Math.sqrt(k + 0.4));
    return [cx + Math.cos(angle) * radius, cy + Math.sin(angle) * radius * 0.85];
  });
}

/**
 * Cancha horizontal en SVG (docs/03 §6): nosotros a la izquierda con las zonas de inicio, rival a la
 * derecha con el mapa de calor por zona de destino, y trayectorias curvas inicio → destino.
 */
export function CourtMap({ map, color }: { map: ZoneMap; color: string }) {
  const uid = useId().replace(/:/g, '');
  // Opacidad de cada punto: la zona con más acciones llega casi al rojo pleno.
  // La intensidad es relativa a la zona con más acciones: esa llega al rojo y las demás se escalan.
  const dots = (count: number) =>
    count === 0 ? 0 : Math.max(1, Math.round((HEAT_DOTS * count) / Math.max(1, map.maxHeat)));
  // Solo las trayectorias principales, para que la cancha se siga leyendo con muchos datos.
  const arrows = [...map.arrows]
    .sort((a, b) => b.count - a.count)
    .filter((a, i, all) => i < MAX_ARROWS && a.count >= (all[0]?.count ?? 0) * 0.25);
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
      aria-label={`Destinos en la cancha rival: ${summary || 'sin datos'}`}
    >
      <defs>
        <linearGradient id={`${uid}-bg`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#9fd6f5" />
          <stop offset="100%" stopColor="#7cc3ec" />
        </linearGradient>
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
            <feFuncR type="table" tableValues={THERMAL.r} />
            <feFuncG type="table" tableValues={THERMAL.g} />
            <feFuncB type="table" tableValues={THERMAL.b} />
            <feFuncA type="table" tableValues={THERMAL.a} />
          </feComponentTransfer>
        </filter>
        <clipPath id={`${uid}-rival`}>
          <rect x={HALF} y={0} width={HALF} height={HALF} />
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
      <rect x={0} y={0} width={HALF * 2} height={HALF} fill={SAND} />
      {/* Zona de ataque (junto a la red), un tono más oscuro */}
      <rect x={HALF - CELL} y={0} width={CELL * 2} height={HALF} fill={SAND_FRONT} />

      {OUR_ZONES.map((row, r) =>
        row.map((zone, c) => (
          <text
            key={`o${zone}`}
            x={c * CELL + CELL / 2}
            y={r * CELL + CELL / 2 + 6}
            textAnchor="middle"
            fontSize={17}
            fill="#8a6a4f"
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

      {/* Mapa térmico sobre la cancha rival */}
      <g clipPath={`url(#${uid}-rival)`} filter={`url(#${uid}-thermal)`}>
        {THEIR_ZONES.map((row, r) =>
          row.map((zone, c) =>
            heatPoints(
              HALF + c * CELL + CELL / 2,
              r * CELL + CELL / 2,
              dots(map.heat[zone]),
              zone,
            ).map(([x, y], k) => (
              <circle key={`h${zone}-${k}`} cx={x} cy={y} r={30} fillOpacity={DOT_ALPHA} />
            )),
          ),
        )}
      </g>

      {/* Zonas rivales (el conteo va en el título de cada zona y en el resumen) */}
      {THEIR_ZONES.map((row, r) =>
        row.map((zone, c) => {
          const count = map.heat[zone];
          const x = HALF + c * CELL + CELL / 2;
          const y = r * CELL + CELL / 2;
          return (
            <g key={`t${zone}`} data-testid={`heat-${zone}`} data-count={count}>
              <title>{`Zona ${zone}: ${count}`}</title>
              <text
                x={x}
                y={y + 6}
                textAnchor="middle"
                fontSize={17}
                fill="#5b3a1e"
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
        const [x1, y1] = center(OUR_ZONES, a.from, 0);
        const [x2, y2] = center(THEIR_ZONES, a.to, HALF);
        const tx = x2 - 16;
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
