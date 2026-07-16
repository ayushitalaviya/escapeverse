import type {
  GameAction,
  GameEvent,
  GameState,
  RoomDefinition,
  ServerPuzzle,
} from "./types";

export function createInitialState(room: RoomDefinition): GameState {
  const start = room.areas.find((a) => a.isStart) ?? room.areas[0];
  const openDoors = room.doors.filter((d) => !d.startsLocked).map((d) => d.id);
  return {
    currentAreaId: start.id,
    unlockedDoorIds: openDoors,
    solvedPuzzleIds: [],
    discoveredClues: [],
    npcMemory: {},
    hintsUsedByPuzzle: {},
    status: "in_progress",
  };
}

/** Pure and secret-free — safe to call from client components to decide
 * which "move to" buttons to render. */
export function isAreaReachable(
  room: RoomDefinition,
  state: GameState,
  areaId: string,
): boolean {
  const area = room.areas.find((a) => a.id === areaId);
  if (!area) return false;
  return area.entryDoorIds.every((doorId) =>
    state.unlockedDoorIds.includes(doorId),
  );
}

/** Applies one deterministic action against the current state. Returns the
 * next state plus the events that occurred, so the caller (API route / UI)
 * can render feedback without recomputing what changed. Does not mutate the
 * input state. AI_CONVERSATION puzzles are not handled here — see
 * applyNpcOutcome, which takes the judge's verdict as input. */
export function applyAction(
  room: RoomDefinition,
  puzzles: ServerPuzzle[],
  state: GameState,
  action: GameAction,
): { state: GameState; events: GameEvent[] } {
  if (state.status !== "in_progress") {
    return { state, events: [] };
  }

  switch (action.type) {
    case "move":
      return applyMove(room, state, action.toAreaId);
    case "submit_puzzle":
      return applySubmitPuzzle(room, puzzles, state, action.puzzleId, action.input);
    case "request_hint":
      return applyHint(puzzles, state, action.puzzleId);
  }
}

function applyMove(
  room: RoomDefinition,
  state: GameState,
  toAreaId: string,
): { state: GameState; events: GameEvent[] } {
  if (!isAreaReachable(room, state, toAreaId)) {
    return { state, events: [] };
  }
  const nextState: GameState = { ...state, currentAreaId: toAreaId };
  const events: GameEvent[] = [{ type: "moved", areaId: toAreaId }];

  const area = room.areas.find((a) => a.id === toAreaId);
  if (area?.isExit) {
    const ending = room.endings.find((e) => e.kind === "success");
    nextState.status = "escaped";
    nextState.endingId = ending?.id;
    events.push({ type: "escaped", endingId: ending?.id ?? "unknown" });
  }
  return { state: nextState, events };
}

function checkSolution(puzzle: ServerPuzzle, input: string | string[]): boolean {
  if (!puzzle.solution) return false;
  if (puzzle.solution.kind === "text" && typeof input === "string") {
    const a = puzzle.solution.caseSensitive ? puzzle.solution.answer : puzzle.solution.answer.toLowerCase();
    const b = puzzle.solution.caseSensitive ? input.trim() : input.trim().toLowerCase();
    return a === b;
  }
  if (puzzle.solution.kind === "sequence" && Array.isArray(input)) {
    return (
      input.length === puzzle.solution.answer.length &&
      input.every((v, i) => v === puzzle.solution!.answer[i])
    );
  }
  return false;
}

function applySubmitPuzzle(
  room: RoomDefinition,
  puzzles: ServerPuzzle[],
  state: GameState,
  puzzleId: string,
  input: string | string[],
): { state: GameState; events: GameEvent[] } {
  const puzzle = puzzles.find((p) => p.id === puzzleId);
  if (!puzzle || state.solvedPuzzleIds.includes(puzzleId)) {
    return { state, events: [] };
  }

  if (!checkSolution(puzzle, input)) {
    return { state, events: [{ type: "puzzle_failed", puzzleId }] };
  }

  return applyPuzzleSolved(room, state, puzzle);
}

/** Shared by deterministic puzzle solving and AI-conversation "convinced"
 * outcomes — both end the same way: mark solved, unlock the linked door. */
export function applyPuzzleSolved(
  room: RoomDefinition,
  state: GameState,
  puzzle: Pick<ServerPuzzle, "id" | "unlocksDoorId">,
): { state: GameState; events: GameEvent[] } {
  const nextState: GameState = {
    ...state,
    solvedPuzzleIds: [...state.solvedPuzzleIds, puzzle.id],
  };
  const events: GameEvent[] = [
    { type: "puzzle_solved", puzzleId: puzzle.id, doorUnlocked: puzzle.unlocksDoorId },
  ];

  if (puzzle.unlocksDoorId && !state.unlockedDoorIds.includes(puzzle.unlocksDoorId)) {
    nextState.unlockedDoorIds = [...state.unlockedDoorIds, puzzle.unlocksDoorId];
    events.push({ type: "door_unlocked", doorId: puzzle.unlocksDoorId });
  }

  void room; // reserved: future puzzles may reveal clues tied to room content
  return { state: nextState, events };
}

function applyHint(
  puzzles: ServerPuzzle[],
  state: GameState,
  puzzleId: string,
): { state: GameState; events: GameEvent[] } {
  const puzzle = puzzles.find((p) => p.id === puzzleId);
  if (!puzzle) return { state, events: [] };

  const used = state.hintsUsedByPuzzle[puzzleId] ?? 0;
  const hint = puzzle.hints[used];
  if (!hint) return { state, events: [] };

  const nextState: GameState = {
    ...state,
    hintsUsedByPuzzle: { ...state.hintsUsedByPuzzle, [puzzleId]: used + 1 },
  };
  return { state: nextState, events: [{ type: "hint_given", puzzleId, hint }] };
}

/** Applies the verdict from lib/ai/judge-conversation.ts. The AI decides
 * whether the argument is convincing; this function is what actually mutates
 * state, so a hallucinated or malformed AI response can never corrupt it. */
export function applyNpcOutcome(
  room: RoomDefinition,
  state: GameState,
  npcId: string,
  playerMessage: string,
  npcReply: string,
  convinced: boolean,
): { state: GameState; events: GameEvent[] } {
  const npc = room.npcs.find((n) => n.id === npcId);
  const prevMemory = state.npcMemory[npcId] ?? { conversation: [], convinced: false };
  const nextMemory = {
    conversation: [
      ...prevMemory.conversation,
      { role: "player" as const, content: playerMessage },
      { role: "npc" as const, content: npcReply },
    ],
    convinced: prevMemory.convinced || convinced,
  };

  let nextState: GameState = {
    ...state,
    npcMemory: { ...state.npcMemory, [npcId]: nextMemory },
  };
  const events: GameEvent[] = [];

  if (convinced && !prevMemory.convinced && npc?.unlocksDoorId) {
    const result = applyPuzzleSolved(room, nextState, {
      id: `npc:${npcId}`,
      unlocksDoorId: npc.unlocksDoorId,
    });
    nextState = result.state;
    events.push(...result.events);
  }

  return { state: nextState, events };
}

export function computeScore(state: GameState, secondsRemaining: number): number {
  const puzzleScore = state.solvedPuzzleIds.length * 20;
  const escapeBonus = state.status === "escaped" ? 100 : 0;
  const noHintBonus = Object.keys(state.hintsUsedByPuzzle).length === 0 ? 50 : 0;
  const timeBonus = state.status === "escaped" ? Math.floor(secondsRemaining / 2) : 0;
  return puzzleScore + escapeBonus + noHintBonus + timeBonus;
}

/** Called on every action so a session that outlived its timer is marked
 * failed even if the player never submits another action. */
export function checkTimeout(
  room: RoomDefinition,
  state: GameState,
  secondsRemaining: number,
): GameState {
  if (state.status === "in_progress" && secondsRemaining <= 0) {
    const ending = room.endings.find((e) => e.kind === "failure");
    return { ...state, status: "failed", endingId: ending?.id };
  }
  return state;
}
