// Static, AI-generated content for a room. Stored once on Room.definition.
// Never mutated after generation — only GameState changes as players play.
export type RoomDefinition = {
  theme: string;
  briefing: string;
  timerLabel: string; // e.g. "Oxygen remaining", "Time until lockdown"
  areas: AreaDefinition[];
  doors: DoorDefinition[];
  npcs: NpcDefinition[];
  endings: EndingDefinition[];
};

export type AreaDefinition = {
  id: string;
  name: string;
  description: string;
  isStart?: boolean;
  isExit?: boolean;
  /** Doors the player must pass through to reach this area from an adjacent one. */
  entryDoorIds: string[];
};

export type DoorDefinition = {
  id: string;
  name: string;
  /** Area unlocking/opening this door grants access to. */
  leadsToAreaId: string;
  startsLocked: boolean;
};

export type NpcDefinition = {
  id: string;
  name: string;
  areaId: string;
  persona: string; // system-prompt-style description of who they are, used by the judge
  greeting: string;
  /** If set, convincing this NPC unlocks the door. */
  unlocksDoorId?: string;
};

export type EndingDefinition = {
  id: string;
  kind: "success" | "failure";
  title: string;
  narrative: string;
};

export const PUZZLE_TYPES = [
  "PASSWORD",
  "IMAGE",
  "SOUND",
  "MORSE_CODE",
  "CAESAR_CIPHER",
  "QR_CODE",
  "MATH",
  "LOGIC",
  "MEMORY",
  "PATTERN",
  "AI_CONVERSATION",
] as const;
export type PuzzleType = (typeof PUZZLE_TYPES)[number];

// Text-only puzzle types the AI can generate today. IMAGE/SOUND/QR_CODE need
// an asset pipeline (Phase 4 on the roadmap) and AI_CONVERSATION is handled
// through NpcDefinition instead of a Puzzle record — see lib/ai/judge-conversation.ts.
export const AI_GENERATABLE_PUZZLE_TYPES = [
  "PASSWORD",
  "MATH",
  "LOGIC",
  "MORSE_CODE",
  "CAESAR_CIPHER",
  "PATTERN",
  "MEMORY",
] as const;
export type AiGeneratablePuzzleType = (typeof AI_GENERATABLE_PUZZLE_TYPES)[number];

// Full puzzle record, server-side only — includes the solution.
export type ServerPuzzle = {
  id: string;
  type: PuzzleType;
  areaId: string;
  unlocksDoorId?: string;
  prompt: string;
  /** Public-safe: tells the client which input widget to render. */
  answerFormat: "text" | "sequence";
  /** null only for AI_CONVERSATION, which has no fixed answer. */
  solution: PuzzleSolution | null;
  hints: string[];
};

export type PuzzleSolution =
  | { kind: "text"; answer: string; caseSensitive?: boolean }
  | { kind: "sequence"; answer: string[] };

// What the client is allowed to see. Solution is stripped, and hints are
// replaced with a count — sending the full hints array up front would leak
// every hint immediately, defeating the escalating request_hint action.
// Actual hint text only reaches the client via the "hint_given" GameEvent.
export type PublicPuzzle = Omit<ServerPuzzle, "solution" | "hints"> & {
  hintsAvailable: number;
};

// Built as an explicit allowlist (not a "strip these secret fields" blocklist)
// so a future secret field added to ServerPuzzle is hidden from the client
// by default instead of leaking until someone remembers to exclude it.
export function toPublicPuzzle(puzzle: ServerPuzzle): PublicPuzzle {
  return {
    id: puzzle.id,
    type: puzzle.type,
    areaId: puzzle.areaId,
    unlocksDoorId: puzzle.unlocksDoorId,
    prompt: puzzle.prompt,
    answerFormat: puzzle.answerFormat,
    hintsAvailable: puzzle.hints.length,
  };
}

export type NpcMemory = {
  conversation: { role: "player" | "npc"; content: string }[];
  convinced: boolean;
};

// The mutable, per-playthrough state. This — not the AI's context window — is
// the single source of truth for "what has happened in this game." The AI is
// consulted for judgment (is this argument convincing?) and content
// (what does the NPC say back?), but every effect it proposes is applied here
// deterministically, so state can never drift or be hallucinated away.
export type GameState = {
  currentAreaId: string;
  unlockedDoorIds: string[];
  solvedPuzzleIds: string[];
  discoveredClues: string[];
  npcMemory: Record<string, NpcMemory>;
  hintsUsedByPuzzle: Record<string, number>;
  status: "in_progress" | "escaped" | "failed";
  endingId?: string;
};

export type GameAction =
  | { type: "move"; toAreaId: string }
  | { type: "submit_puzzle"; puzzleId: string; input: string | string[] }
  | { type: "request_hint"; puzzleId: string };

export type GameEvent =
  | { type: "moved"; areaId: string }
  | { type: "puzzle_solved"; puzzleId: string; doorUnlocked?: string }
  | { type: "puzzle_failed"; puzzleId: string }
  | { type: "hint_given"; puzzleId: string; hint: string }
  | { type: "door_unlocked"; doorId: string }
  | { type: "escaped"; endingId: string }
  | { type: "failed"; endingId?: string };
