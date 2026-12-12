import { COURT_PALETTES } from '@/lib/courtColors';
import type { ZoneMap } from '@/domain/reports/maps';
import type { Modality, Zone } from '@/domain/types';
import { OUR_ZONES, THEIR_ZONES, zoneCell } from '@/features/scouting/courtGeometry';
import { dotsFor, heatPoints, mainArrows, thermalPixels } from '@/lib/thermal';

/** Mismas medidas que el SVG de la pantalla (CourtMap): una zona mide 100 y el margen 48. */
const CELL = 100;
const HALF = CELL * 3;
const PAD = 48;
export const COURT_IMAGE_RATIO = (HALF * 2 + PAD * 2) / (HALF + PAD * 2);

/** Píxeles por unidad de cancha en la imagen del PDF (nítida al imprimir, liviana para el celular). */
const SCALE = 2;

const center = (grid: Zone[][], zone: Zone, offsetX: number): [number, number] => {
  const [r, c] = zoneCell(grid, zone);
  return [offsetX + c * CELL + CELL / 2, r * CELL + CELL / 2];
};

function hexToRgb(hex: string): [number, number, number] {
  const n = Number.parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

/**
 * Dibuja en un canvas el mapa de calor con trayectorias, igual al de la pestaña Mapas, y lo devuelve
 * como PNG en `data:`. `null` si el navegador no puede dibujar (p. ej. en las pruebas).
 */
export function courtImage(
  map: ZoneMap,
  color: string,
  rival = false,
  modality: Modality = 'beach',
): string | null {
  const palette = COURT_PALETTES[modality];
  // Normal: de nuestra cancha a la rival; `rival`: de la cancha rival a la nuestra (como CourtMap).
  const source = rival ? { grid: THEIR_ZONES, x0: HALF } : { grid: OUR_ZONES, x0: 0 };
  const target = rival ? { grid: OUR_ZONES, x0: 0 } : { grid: THEIR_ZONES, x0: HALF };
  const dir = rival ? -1 : 1;
  if (typeof document === 'undefined') return null;
  const width = (HALF * 2 + PAD * 2) * SCALE;
  const height = (HALF + PAD * 2) * SCALE;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  ctx.scale(SCALE, SCALE);
  ctx.translate(PAD, PAD);

  // Fondo celeste, cancha arena y zona de ataque más oscura.
  const bg = ctx.createLinearGradient(0, -PAD, 0, HALF + PAD);
  bg.addColorStop(0, palette.outer[0]);
  bg.addColorStop(1, palette.outer[1]);
  ctx.fillStyle = bg;
  ctx.fillRect(-PAD, -PAD, HALF * 2 + PAD * 2, HALF + PAD * 2);
  ctx.fillStyle = palette.court;
  ctx.fillRect(0, 0, HALF * 2, HALF);
  ctx.fillStyle = palette.front;
  ctx.fillRect(HALF - CELL, 0, CELL * 2, HALF);
  if (palette.grain) {
    // Vetas de la madera: tablas horizontales con juntas alternadas.
    ctx.strokeStyle = palette.grain;
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let y = 0; y < HALF; y += 24) {
      ctx.moveTo(0, y + 0.5);
      ctx.lineTo(HALF * 2, y + 0.5);
      const joint = (y / 24) % 2 === 0 ? 137 : 412;
      ctx.moveTo(joint, y);
      ctx.lineTo(joint, y + 12);
    }
    ctx.stroke();
  }

  // Mapa térmico de la cancha de destino (calculado píxel a píxel: igual en todos los navegadores).
  const points: [number, number][] = [];
  target.grid.forEach((row, r) =>
    row.forEach((zone, c) => {
      points.push(
        ...heatPoints(
          c * CELL + CELL / 2,
          r * CELL + CELL / 2,
          dotsFor(map.heat[zone], map.maxHeat),
          zone,
        ),
      );
    }),
  );
  const heatW = HALF * SCALE;
  const heatH = HALF * SCALE;
  const heat = document.createElement('canvas');
  heat.width = heatW;
  heat.height = heatH;
  const hctx = heat.getContext('2d');
  if (hctx) {
    const image = hctx.createImageData(heatW, heatH);
    image.data.set(thermalPixels(points, heatW, heatH, SCALE));
    hctx.putImageData(image, 0, 0);
    ctx.drawImage(heat, target.x0, 0, HALF, HALF);
  }

  // Líneas: rejilla, líneas de 3 m (punteadas por fuera) y contorno.
  ctx.strokeStyle = 'rgba(255,255,255,0.75)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (const y of [CELL, CELL * 2]) {
    ctx.moveTo(0, y);
    ctx.lineTo(HALF * 2, y);
  }
  for (const x of [CELL, HALF + CELL * 2]) {
    ctx.moveTo(x, 0);
    ctx.lineTo(x, HALF);
  }
  ctx.stroke();
  ctx.strokeStyle = '#ffffff';
  for (const x of [HALF - CELL, HALF + CELL]) {
    ctx.lineWidth = 4;
    ctx.setLineDash([]);
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, HALF);
    ctx.stroke();
    ctx.setLineDash([10, 8]);
    ctx.beginPath();
    ctx.moveTo(x, -PAD + 6);
    ctx.lineTo(x, -4);
    ctx.moveTo(x, HALF + 4);
    ctx.lineTo(x, HALF + PAD - 6);
    ctx.stroke();
  }
  ctx.setLineDash([]);
  ctx.lineWidth = 5;
  ctx.strokeRect(0, 0, HALF * 2, HALF);

  // Etiquetas de zona.
  ctx.font = '17px Helvetica, Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const label = (zone: Zone, x: number, y: number) => {
    ctx.lineWidth = 3;
    ctx.strokeStyle = 'rgba(255,255,255,0.55)';
    ctx.strokeText(`Z${zone}`, x, y);
    ctx.fillStyle = palette.zoneText;
    ctx.fillText(`Z${zone}`, x, y);
  };
  OUR_ZONES.forEach((row, r) =>
    row.forEach((zone, c) => label(zone, c * CELL + CELL / 2, r * CELL + CELL / 2)),
  );
  THEIR_ZONES.forEach((row, r) =>
    row.forEach((zone, c) => label(zone, HALF + c * CELL + CELL / 2, r * CELL + CELL / 2)),
  );

  // Red con postes.
  ctx.lineCap = 'butt';
  ctx.strokeStyle = '#0a1f3a';
  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.moveTo(HALF, -PAD + 10);
  ctx.lineTo(HALF, HALF + PAD - 10);
  ctx.stroke();
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 5;
  ctx.stroke();
  ctx.fillStyle = '#334155';
  for (const y of [-PAD + 10, HALF + PAD - 10]) {
    ctx.beginPath();
    ctx.arc(HALF, y, 7, 0, Math.PI * 2);
    ctx.fill();
  }

  // Trayectorias: curvas con degradado y punta de flecha.
  const arrows = mainArrows(map.arrows);
  const maxArrow = Math.max(1, ...arrows.map((a) => a.count));
  const [cr, cg, cb] = hexToRgb(color);
  ctx.lineCap = 'round';
  for (const a of arrows) {
    const [x1, y1] = center(source.grid, a.from, source.x0);
    const [x2, y2] = center(target.grid, a.to, target.x0);
    const tx = x2 - 16 * dir;
    const ty = y2 - 8;
    const cx = (x1 + x2) / 2;
    const cy = Math.min(y1, y2) - 70;
    const width = 3 + (6 * a.count) / maxArrow;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.quadraticCurveTo(cx, cy, tx, ty);
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.lineWidth = width + 4;
    ctx.stroke();
    const grad = ctx.createLinearGradient(x1, y1, tx, ty);
    grad.addColorStop(0, `rgba(${cr},${cg},${cb},0.25)`);
    grad.addColorStop(1, `rgba(${cr},${cg},${cb},0.95)`);
    ctx.strokeStyle = grad;
    ctx.lineWidth = width;
    ctx.stroke();
    // Punta: en la dirección de la tangente al final de la curva.
    const angle = Math.atan2(ty - cy, tx - cx);
    const size = 16;
    ctx.save();
    ctx.translate(tx, ty);
    ctx.rotate(angle);
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(size * 0.6, 0);
    ctx.lineTo(-size * 0.4, -size / 2);
    ctx.lineTo(-size * 0.15, 0);
    ctx.lineTo(-size * 0.4, size / 2);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  return canvas.toDataURL('image/png');
}
