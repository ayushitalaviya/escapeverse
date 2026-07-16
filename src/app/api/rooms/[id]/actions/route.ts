import { NextResponse } from "next/server";
import { z } from "zod";
import { getRoomSession, saveRoomState, secondsRemaining } from "@/lib/db/room-store";
import {
  applyAction,
  applyNpcOutcome,
  checkTimeout,
  computeScore,
} from "@/lib/game/engine";
import type { GameEvent } from "@/lib/game/types";
import { judgeConversation } from "@/lib/ai/judge-conversation";
import { toPublicView } from "@/lib/game/public-view";

const ActionSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("move"), toAreaId: z.string() }),
  z.object({
    type: z.literal("submit_puzzle"),
    puzzleId: z.string(),
    input: z.union([z.string(), z.array(z.string())]),
  }),
  z.object({ type: z.literal("request_hint"), puzzleId: z.string() }),
  z.object({ type: z.literal("talk_npc"), npcId: z.string(), message: z.string().min(1) }),
]);

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const record = getRoomSession(id);
  if (!record) {
    return NextResponse.json({ error: "Room not found" }, { status: 404 });
  }

  const json = await request.json().catch(() => null);
  const parsed = ActionSchema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid action" }, { status: 400 });
  }

  // Enforce the timer server-side so a session can't be kept alive past its
  // limit just by not submitting a losing action.
  record.state = checkTimeout(record.definition, record.state, secondsRemaining(record));

  let events: GameEvent[] = [];
  if (record.state.status === "in_progress") {
    const action = parsed.data;
    if (action.type === "talk_npc") {
      const npc = record.definition.npcs.find((n) => n.id === action.npcId);
      if (!npc) {
        return NextResponse.json({ error: "Unknown NPC" }, { status: 400 });
      }
      const verdict = await judgeConversation({
        npc,
        memory: record.state.npcMemory[npc.id],
        playerMessage: action.message,
      });
      const result = applyNpcOutcome(
        record.definition,
        record.state,
        npc.id,
        action.message,
        verdict.reply,
        verdict.convinced,
      );
      record.state = result.state;
      events = result.events;
    } else {
      const result = applyAction(record.definition, record.puzzles, record.state, action);
      record.state = result.state;
      events = result.events;
    }
  }

  saveRoomState(record.id, record.state);

  const score =
    record.state.status !== "in_progress"
      ? computeScore(record.state, secondsRemaining(record))
      : undefined;

  return NextResponse.json({ ...toPublicView(record), events, score });
}
