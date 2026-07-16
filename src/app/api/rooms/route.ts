import { NextResponse } from "next/server";
import { z } from "zod";
import { generateRoom } from "@/lib/ai/generate-room";
import { createRoomSession } from "@/lib/db/room-store";
import { toPublicView } from "@/lib/game/public-view";
import { getCurrentUser } from "@/lib/auth/current-user";
import { DIFFICULTY_TIME_LIMIT_SECS, ROOM_DIFFICULTIES, ROOM_MODES } from "@/lib/game/params";

const CreateRoomSchema = z.object({
  mode: z.enum(ROOM_MODES),
  difficulty: z.enum(ROOM_DIFFICULTIES),
});

export async function POST(request: Request) {
  const json = await request.json().catch(() => null);
  const parsed = CreateRoomSchema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
  }

  // Ensures a guest identity cookie exists even before real auth is wired up.
  await getCurrentUser();

  const { mode, difficulty } = parsed.data;
  const { definition, puzzles } = await generateRoom({ mode, difficulty });
  const record = createRoomSession({
    mode,
    difficulty,
    timeLimitSecs: DIFFICULTY_TIME_LIMIT_SECS[difficulty],
    definition,
    puzzles,
  });

  return NextResponse.json(toPublicView(record), { status: 201 });
}
