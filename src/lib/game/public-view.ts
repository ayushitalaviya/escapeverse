import type { RoomRecord } from "@/lib/db/room-store";
import { secondsRemaining } from "@/lib/db/room-store";
import { toPublicPuzzle, type GameState, type PublicPuzzle, type RoomDefinition } from "./types";
import type { RoomDifficulty, RoomMode } from "./params";

// What the client is allowed to see for a room: definitions and current
// state, but every ServerPuzzle has its solution stripped.
export type PublicRoomView = {
  id: string;
  mode: RoomMode;
  difficulty: RoomDifficulty;
  definition: RoomDefinition;
  puzzles: PublicPuzzle[];
  state: GameState;
  secondsRemaining: number;
  timeLimitSecs: number;
};

export function toPublicView(record: RoomRecord): PublicRoomView {
  return {
    id: record.id,
    mode: record.mode,
    difficulty: record.difficulty,
    definition: record.definition,
    puzzles: record.puzzles.map(toPublicPuzzle),
    state: record.state,
    secondsRemaining: secondsRemaining(record),
    timeLimitSecs: record.timeLimitSecs,
  };
}
