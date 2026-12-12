# 02 — Arquitectura y modelo de datos

## 1. Carpetas

```
src/
  domain/
    types.ts          # tipos de la sección 2
    constants.ts      # SKILLS, ALLOWED_EVALS, KINDS_BY_SKILL, LABELS, MAX_SUBS_PER_SET, formatos de piso y playa
    rules/
      common.ts       # opp, pointFor, pointTypeFor, isSetOver, setTarget
      indoor.ts       # rotate, rotationOf, líbero, cambios
      beach.ts        # orden de saque, avisos de cambio de cancha y tiempo técnico
    replay.ts         # replay(match): MatchState (puro, determinista)
    suggestions.ts    # suggestNext(state, match): Suggestion
    codeParser.ts     # parseCode(text, match, state): ParseResult
    reports/          # playerStats, teamStats, attackStats, maps, progression
    __tests__/        # un test por escenario de docs/05 + propiedades (fast-check) + helpers.ts
  storage/
    rosterStorage.ts  # plantilla en localStorage
    matchStorage.ts   # partido en curso en localStorage
  export/
    filename.ts       # nombre del archivo PDF
    pdf/              # buildReportPdf.ts (documento con jsPDF) y courtImage.ts (mapa térmico en canvas)
  store/
    rosterStore.ts
    matchStore.ts     # partido + estado derivado memoizado + deshacer/rehacer
  features/  home/  roster/  match-setup/  scouting/  report/
  components/
  lib/       uuid.ts  localDate.ts  wakeLock.ts  download.ts
  app/       App.tsx  router (HashRouter)  layout con logo
```

Dependencias permitidas: `features → store → (domain, storage, export)`. **`domain` no importa nada fuera de sí mismo ni APIs del navegador** (regla de ESLint `no-restricted-imports`).

## 2. Tipos (src/domain/types.ts)

```ts
export type Side = 'us' | 'them';
export type Modality = 'indoor' | 'beach';
export type Skill = 'S' | 'R' | 'E' | 'A' | 'B' | 'D' | 'F';
export type Evaluation = '#' | '+' | '!' | '-' | '/' | '=';
export type Kind = 'Q' | 'M' | 'H' | 'T' | 'O';
export type Zone = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9;
export type Role = 'S' | 'OH' | 'MB' | 'OPP' | 'L' | 'U';
export type Lineup = [string, string, string, string, string, string]; // índice 0 = P1
export type PointType = 'ace' | 'attack' | 'block' | 'serve' | 'opponentError' | 'ourError' | 'other';

export interface Player { id: string; number: number; name: string; role: Role }

export interface Match {
  id: string;
  schemaVersion: 1;
  modality: Modality;
  date: string;              // YYYY-MM-DD local
  teamName?: string;         // nuestro equipo; vacío o ausente (partidos viejos) → "Nosotros"
  opponentName: string;
  competition: string;
  setPoints: 25 | 21;        // piso; en playa siempre 21
  players: Player[];         // copia de la plantilla (piso) o la pareja (playa)
  events: MatchEvent[];      // el orden del arreglo ES el orden cronológico
  createdAt: string;
  updatedAt: string;
}

interface EventBase { id: string; ts: string } // ts = ISO del momento de registro

export type MatchEvent =
  | (EventBase & { type: 'setStart'; setNumber: number; firstServe: Side;
      lineup?: Lineup; setterId?: string; liberoIds?: string[];   // piso
      servingOrder?: [string, string] })                           // playa
  | (EventBase & { type: 'action'; playerId: string | null; skill: Skill; evaluation: Evaluation;
      kind?: Kind; startZone?: Zone; endZone?: Zone; note?: string })
  | (EventBase & {
      type: 'opponentPoint';
      how: 'attack' | 'serve' | 'block' | 'other';
      startZone?: Zone; // solo con 'attack': zona rival desde donde atacó (docs/01 §12)
      endZone?: Zone; // solo con 'attack': zona de nuestra cancha donde cayó
    })
  | (EventBase & { type: 'opponentError' })
  | (EventBase & { type: 'substitution'; outId: string; inId: string })
  | (EventBase & { type: 'liberoIn'; liberoId: string; replacedId: string })
  | (EventBase & { type: 'liberoOut'; liberoId: string })
  | (EventBase & { type: 'setterChange'; playerId: string })
  | (EventBase & { type: 'timeout'; side: Side })
  | (EventBase & { type: 'scoreCorrection'; us: number; them: number })
  | (EventBase & { type: 'lineupCorrection'; lineup?: Lineup; servingOrder?: [string, string]; servingSide?: Side })
  | (EventBase & { type: 'setEnd'; reason: 'manual' });

export interface Diagnostic { eventId: string; severity: 'info' | 'warning' | 'error'; code: string; message: string }

export interface EnrichedAction {
  event: Extract<MatchEvent, { type: 'action' }>;
  setNumber: number; rallyIndex: number;
  servingSide: Side; server: string | null; rotation: number | null;  // al inicio del rally
  scoreBefore: Record<Side, number>;
  pointTo: Side | null;
  phase: 'K1' | 'K2' | null;
  receptionEvalBefore: Evaluation | null;
}

export interface Rally {
  setNumber: number; index: number;
  servingSide: Side; server: string | null; rotation: number | null;
  winner: Side | null;                 // null solo en el rally abierto
  pointType: PointType | null;
  scoreAfter: Record<Side, number> | null;
  endedBy: string | null;              // id del evento que dio el punto
  actionIds: string[];
}

export interface SetState {
  setNumber: number; score: Record<Side, number>; winner: Side | null; finished: boolean;
  subsUsed: number; timeoutsUsed: Record<Side, number>;
}

export interface MatchState {
  sets: SetState[]; currentSet: SetState | null;
  setsWon: Record<Side, number>; finished: boolean; winner: Side | null;
  servingSide: Side | null; server: string | null;
  lineup: Lineup | null; setterId: string | null; rotation: number | null;          // piso
  liberoOnCourt: { liberoId: string; replacedId: string } | null;                    // piso
  servingOrder: [string, string] | null; nextServerIndex: 0 | 1 | null;             // playa
  rallies: Rally[]; currentRally: Rally | null;
  actions: EnrichedAction[];
  diagnostics: Diagnostic[];
}
```

## 3. Motor

- `replay(match)`: pura, sin `Date.now()` ni aleatoriedad, con `switch` exhaustivo. Menos de 20 ms con 1.000 eventos (prueba de rendimiento).
- `matchStore` memoiza el resultado y guarda una pila de deshacer/rehacer.
- Propiedades a probar con fast-check (secuencias aleatorias de acciones, `opponentPoint` y `opponentError`, sin correcciones):
  1. Marcador del set = rallies cerrados del set, separados por ganador.
  2. Ningún marcador negativo; ningún punto después de terminado el set.
  3. Quitar el último evento deja exactamente el estado anterior.
  4. Mismo arreglo de eventos → mismo resultado.
  5. Piso: rotación entre 1 y 6 y lineup con 6 ids distintos. Playa: el sacador siempre es uno de los dos jugadores y nunca saca el mismo dos turnos seguidos.

## 4. Guardado local (localStorage)

| Clave | Contenido |
| --- | --- |
| `sporixdata:v1:roster` | `Player[]` de nuestro equipo |
| `sporixdata:v1:match` | El `Match` en curso |

- Leer y escribir siempre con `try/catch`. Si el JSON no se puede leer o su `schemaVersion` no es 1, descartarlo y mostrar "No se pudo recuperar el partido anterior".
- Guardar el partido después de cada cambio en `events`.
- Al crear un partido nuevo con uno ya guardado: confirmar "Se borrará el partido actual. ¿Ya descargaste el reporte?".

## 5. Salidas

- **PDF (única salida):** apartado "PDF" (`/partido/pdf`) donde se eligen las secciones (estadísticas, mapa de ataque, mapa de saque, ataques del rival) y el set. "Descargar PDF" genera el archivo **dentro de la app con jsPDF** (cargado solo al descargar): A4 horizontal, portada (logo, equipos, sets y marcadores, fecha y secciones), logo en el encabezado, una sección por página, mapas térmicos dibujados en canvas, nombre `sporixdata-AAAA-MM-DD-rival.pdf`. En pantallas táctiles el PDF se genera primero y el botón "Guardar o compartir PDF" abre el menú Compartir del sistema (Guardar en Archivos, WhatsApp, correo) con un toque nuevo, porque el celular solo abre Compartir justo después de un toque y generar el PDF toma unos segundos; en computador lo descarga. Decisión del usuario del 2026-12-09: `window.print()` no funciona desde el ícono de inicio del iPhone.
- **Sin CSV** (decisión del usuario del 2026-12-09: el reporte se descarga solo en PDF).

## 6. Pruebas

| Tipo | Herramienta | Cubre |
| --- | --- | --- |
| Dominio | Vitest | Todos los escenarios de `docs/05`, el parser, las sugerencias y los reportes. Cobertura ≥ 95 %. |
| Propiedades | fast-check | Las 5 propiedades de la sección 3 |
| Guardado | Vitest (jsdom) | Plantilla y partido: guardar, leer, archivo corrupto |
| Componentes | Testing Library | Flujo jugador → fundamento → evaluación, deshacer, punto rival |
| E2E | Playwright (1280×800 y 844×390, celular horizontal) | Plantilla → partido de piso → un set → reporte; lo mismo en playa |

## 7. CI y publicación

- GitHub Actions: `npm ci && npm run check && npm run build` en cada push.
- Cloudflare Pages: comando `npm run build`, carpeta `dist`, sin variables de entorno. Proyecto `sporixdata` → https://sporixdata.pages.dev; publicar con `npm run deploy`.
