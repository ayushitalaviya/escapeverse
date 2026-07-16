import { randomUUID } from "crypto";
import { createInitialState } from "@/lib/game/engine";
import type { GameState, RoomDefinition, ServerPuzzle } from "@/lib/game/types";
import type { RoomDifficulty, RoomMode } from "@/lib/game/params";

export type RoomRecord = {
  id: string;
  mode: RoomMode;
  difficulty: RoomDifficulty;
  timeLimitSecs: number;
  startedAtMs: number;
  definition: RoomDefinition;
  puzzles: ServerPuzzle[];
  state: GameState;
};

// In-memory store for Phase 1. Good enough for local dev and a single
// long-lived server process, but does NOT survive server restarts or scale
// across multiple instances. Swap for the Prisma-backed GameSession/Room
// tables (see prisma/schema.prisma) in Phase 2 — every function here keeps
// the same signature so callers (API routes) won't need to change.
const rooms = new Map<string, RoomRecord>();

export function createRoomSession(params: {
  mode: RoomMode;
  difficulty: RoomDifficulty;
  timeLimitSecs: number;
  definition: RoomDefinition;
  puzzles: ServerPuzzle[];
}): RoomRecord {
  const record: RoomRecord = {
    id: randomUUID(),
    mode: params.mode,
    difficulty: params.difficulty,
    timeLimitSecs: params.timeLimitSecs,
    startedAtMs: Date.now(),
    definition: params.definition,
    puzzles: params.puzzles,
    state: createInitialState(params.definition),
  };
  rooms.set(record.id, record);
  return record;
}

export function getRoomSession(id: string): RoomRecord | undefined {
  return rooms.get(id);
}

export function saveRoomState(id: string, state: GameState): void {
  const record = rooms.get(id);
  if (record) record.state = state;
}

export function secondsRemaining(record: RoomRecord): number {
  const elapsed = (Date.now() - record.startedAtMs) / 1000;
  return Math.max(0, Math.ceil(record.timeLimitSecs - elapsed));
}
