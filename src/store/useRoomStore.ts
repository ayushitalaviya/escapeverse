import { create } from "zustand";
import type { PublicRoomView } from "@/lib/game/public-view";
import type { GameEvent } from "@/lib/game/types";
import type { RoomDifficulty, RoomMode } from "@/lib/game/params";

type ActionResult = PublicRoomView & { events: GameEvent[]; score?: number };

type RoomStoreState = {
  room: PublicRoomView | null;
  loading: boolean;
  error: string | null;
  pendingAction: boolean;
  lastEvents: GameEvent[];
  score: number | undefined;
  createRoom: (mode: RoomMode, difficulty: RoomDifficulty) => Promise<string>;
  loadRoom: (id: string) => Promise<void>;
  move: (toAreaId: string) => Promise<void>;
  submitPuzzle: (puzzleId: string, input: string | string[]) => Promise<void>;
  requestHint: (puzzleId: string) => Promise<void>;
  talkToNpc: (npcId: string, message: string) => Promise<void>;
};

async function postAction(roomId: string, action: unknown): Promise<ActionResult> {
  const res = await fetch(`/api/rooms/${roomId}/actions`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(action),
  });
  if (!res.ok) throw new Error((await res.json().catch(() => null))?.error ?? "Action failed");
  return res.json();
}

export const useRoomStore = create<RoomStoreState>((set, get) => ({
  room: null,
  loading: false,
  error: null,
  pendingAction: false,
  lastEvents: [],
  score: undefined,

  createRoom: async (mode, difficulty) => {
    set({ loading: true, error: null });
    try {
      const res = await fetch("/api/rooms", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mode, difficulty }),
      });
      if (!res.ok) throw new Error((await res.json().catch(() => null))?.error ?? "Failed to create room");
      const room: PublicRoomView = await res.json();
      set({ room, loading: false, score: undefined, lastEvents: [] });
      return room.id;
    } catch (err) {
      set({ loading: false, error: err instanceof Error ? err.message : "Failed to create room" });
      throw err;
    }
  },

  loadRoom: async (id) => {
    set({ loading: true, error: null });
    try {
      const res = await fetch(`/api/rooms/${id}`);
      if (!res.ok) throw new Error((await res.json().catch(() => null))?.error ?? "Room not found");
      const room: PublicRoomView = await res.json();
      set({ room, loading: false, score: undefined, lastEvents: [] });
    } catch (err) {
      set({ loading: false, error: err instanceof Error ? err.message : "Room not found" });
    }
  },

  move: async (toAreaId) => {
    const room = get().room;
    if (!room) return;
    set({ pendingAction: true });
    try {
      const result = await postAction(room.id, { type: "move", toAreaId });
      set({ room: result, lastEvents: result.events, score: result.score, pendingAction: false });
    } catch (err) {
      set({ pendingAction: false, error: err instanceof Error ? err.message : "Move failed" });
    }
  },

  submitPuzzle: async (puzzleId, input) => {
    const room = get().room;
    if (!room) return;
    set({ pendingAction: true });
    try {
      const result = await postAction(room.id, { type: "submit_puzzle", puzzleId, input });
      set({ room: result, lastEvents: result.events, score: result.score, pendingAction: false });
    } catch (err) {
      set({ pendingAction: false, error: err instanceof Error ? err.message : "Submission failed" });
    }
  },

  requestHint: async (puzzleId) => {
    const room = get().room;
    if (!room) return;
    set({ pendingAction: true });
    try {
      const result = await postAction(room.id, { type: "request_hint", puzzleId });
      set({ room: result, lastEvents: result.events, score: result.score, pendingAction: false });
    } catch (err) {
      set({ pendingAction: false, error: err instanceof Error ? err.message : "Hint failed" });
    }
  },

  talkToNpc: async (npcId, message) => {
    const room = get().room;
    if (!room) return;
    set({ pendingAction: true });
    try {
      const result = await postAction(room.id, { type: "talk_npc", npcId, message });
      set({ room: result, lastEvents: result.events, score: result.score, pendingAction: false });
    } catch (err) {
      set({ pendingAction: false, error: err instanceof Error ? err.message : "Message failed" });
    }
  },
}));
