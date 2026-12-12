export type Side = 'us' | 'them';
export type Modality = 'indoor' | 'beach';
export type Skill = 'S' | 'R' | 'E' | 'A' | 'B' | 'D' | 'F';
export type Evaluation = '#' | '+' | '!' | '-' | '/' | '=';
export type Kind = 'Q' | 'M' | 'H' | 'T' | 'O';
export type Zone = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9;
export type Role = 'S' | 'OH' | 'MB' | 'OPP' | 'L' | 'U';
export type Lineup = [string, string, string, string, string, string]; // índice 0 = P1
export type PointType =
  'ace' | 'attack' | 'block' | 'serve' | 'opponentError' | 'ourError' | 'other';

export interface Player {
  id: string;
  number: number;
  name: string;
  role: Role;
}

export interface Match {
  id: string;
  schemaVersion: 1;
  modality: Modality;
  date: string; // YYYY-MM-DD local
  /** Nuestro equipo; vacío o ausente (partidos guardados antes) → "Nosotros". */
  teamName?: string;
  opponentName: string;
  competition: string;
  setPoints: 25 | 21; // piso; en playa siempre 21
  players: Player[]; // copia de la plantilla (piso) o la pareja (playa)
  events: MatchEvent[]; // el orden del arreglo ES el orden cronológico
  createdAt: string;
  updatedAt: string;
}

interface EventBase {
  id: string;
  ts: string; // ISO del momento de registro
}

export type MatchEvent =
  | (EventBase & {
      type: 'setStart';
      setNumber: number;
      firstServe: Side;
      lineup?: Lineup;
      setterId?: string;
      liberoIds?: string[]; // piso
      servingOrder?: [string, string]; // playa
    })
  | (EventBase & {
      type: 'action';
      playerId: string | null;
      skill: Skill;
      evaluation: Evaluation;
      kind?: Kind;
      startZone?: Zone;
      endZone?: Zone;
      note?: string;
    })
  | (EventBase & {
      type: 'opponentPoint';
      how: 'attack' | 'serve' | 'block' | 'other';
      /** Solo con `attack` (docs/01 §12): zona de la cancha rival desde donde atacó. */
      startZone?: Zone;
      /** Solo con `attack`: zona de nuestra cancha donde cayó. */
      endZone?: Zone;
    })
  | (EventBase & { type: 'opponentError' })
  | (EventBase & { type: 'substitution'; outId: string; inId: string })
  | (EventBase & { type: 'liberoIn'; liberoId: string; replacedId: string })
  | (EventBase & { type: 'liberoOut'; liberoId: string })
  | (EventBase & { type: 'setterChange'; playerId: string })
  | (EventBase & { type: 'timeout'; side: Side })
  | (EventBase & { type: 'scoreCorrection'; us: number; them: number })
  | (EventBase & {
      type: 'lineupCorrection';
      lineup?: Lineup;
      servingOrder?: [string, string];
      servingSide?: Side;
    })
  | (EventBase & { type: 'setEnd'; reason: 'manual' });

export type ActionEvent = Extract<MatchEvent, { type: 'action' }>;

export interface Diagnostic {
  eventId: string;
  severity: 'info' | 'warning' | 'error';
  code: string;
  message: string;
}

export interface EnrichedAction {
  event: ActionEvent;
  setNumber: number;
  rallyIndex: number;
  servingSide: Side;
  server: string | null;
  rotation: number | null; // al inicio del rally
  scoreBefore: Record<Side, number>;
  pointTo: Side | null;
  phase: 'K1' | 'K2' | null;
  receptionEvalBefore: Evaluation | null;
}

export interface Rally {
  setNumber: number;
  index: number;
  servingSide: Side;
  server: string | null;
  rotation: number | null;
  winner: Side | null; // null solo en el rally abierto
  pointType: PointType | null;
  scoreAfter: Record<Side, number> | null;
  endedBy: string | null; // id del evento que dio el punto
  actionIds: string[];
}

export interface SetState {
  setNumber: number;
  score: Record<Side, number>;
  winner: Side | null;
  finished: boolean;
  subsUsed: number;
  timeoutsUsed: Record<Side, number>;
}

export interface MatchState {
  sets: SetState[];
  currentSet: SetState | null;
  setsWon: Record<Side, number>;
  finished: boolean;
  winner: Side | null;
  servingSide: Side | null;
  server: string | null;
  lineup: Lineup | null;
  setterId: string | null;
  rotation: number | null; // piso
  liberoOnCourt: { liberoId: string; replacedId: string } | null; // piso
  servingOrder: [string, string] | null;
  nextServerIndex: 0 | 1 | null; // playa
  rallies: Rally[];
  currentRally: Rally | null;
  actions: EnrichedAction[];
  diagnostics: Diagnostic[];
}
