export type Kind = "player" | "report" | "match" | "training" | "drill" | "play";

export type Item<T = Record<string, unknown>> = {
  id: string;
  kind: Kind;
  data: T;
  created_at: string;
  updated_at: string;
};

export const AREAS = [
  { key: "tir", label: "Tir", hint: "Mecànica, selecció i encert" },
  { key: "bot", label: "Bot", hint: "Maneig amb les dues mans, canvis de direcció" },
  { key: "passada", label: "Passada", hint: "Precisió, visió i timing" },
  { key: "defensa", label: "Defensa", hint: "Posició, desplaçaments, ajudes" },
  { key: "rebot", label: "Rebot", hint: "Bloqueig de rebot i agressivitat" },
  { key: "lectura", label: "Lectura de joc", hint: "Decisions, espais, entendre el sistema" },
  { key: "fisic", label: "Físic", hint: "Velocitat, resistència, força" },
  { key: "actitud", label: "Actitud", hint: "Esforç, compromís, comunicació" },
] as const;

export type AreaKey = (typeof AREAS)[number]["key"];
export type Scores = Partial<Record<AreaKey, number>>;

export const POSITIONS = ["Base", "Escorta", "Aler", "Ala-pivot", "Pivot"] as const;

export type PlayerStatus = "activa" | "lesionada" | "doblant";

export type Player = {
  name: string;
  number?: string;
  position?: string;
  birthYear?: string;
  status: PlayerStatus;
  injury?: string;
  injurySince?: string;
  returnDate?: string;
  notes?: string;
};

export type Report = {
  playerId: string;
  date: string;
  scores: Scores;
  strengths?: string;
  improve?: string;
  goals?: string;
  notes?: string;
};

export type StatLine = { min?: number; pts?: number; reb?: number; ast?: number; rob?: number; per?: number; fal?: number };

export type Match = {
  date: string;
  rival: string;
  home: boolean;
  competition?: string;
  us?: number;
  them?: number;
  stats: Record<string, StatLine>;
  notes?: string;
  /** Si hi és, és un partit d'un rival (no nostre): "us" són els punts d'aquest rival i "rival" el seu contrari. */
  scoutOf?: string;
};

export type Attendance = "present" | "absent" | "justificada" | "lesionada";

export type TrainingBlock = { ref: string; minutes: number; note?: string };

export type Training = {
  date: string;
  time?: string;
  goal?: string;
  blocks: TrainingBlock[];
  attendance: Record<string, Attendance>;
  notes?: string;
};

// ----- Pissarra -----
export type Token = { id: string; t: "o" | "x" | "c"; n?: string; x: number; y: number };
export type ArrowType = "move" | "pass" | "dribble" | "screen" | "shot" | "handoff";
export type Arrow = { type: ArrowType; x1: number; y1: number; x2: number; y2: number; pid?: string; to?: string };
export type Step = { tokens: Token[]; ball?: string; arrows: Arrow[]; note?: string; hl?: string };
export type Diagram = { steps: Step[] };

export type LibKind = "exercici" | "sistema" | "jugada";

export type LibEntry = {
  id: string;
  type: LibKind;
  title: string;
  areas: AreaKey[];
  summary: string;
  minutes?: number;
  players?: string;
  material?: string;
  steps?: string[];
  keys?: string[];
  variants?: string[];
  diagram?: Diagram;
  own?: boolean;
};
