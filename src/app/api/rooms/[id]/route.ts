import { NextResponse } from "next/server";
import { getRoomSession } from "@/lib/db/room-store";
import { toPublicView } from "@/lib/game/public-view";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const record = getRoomSession(id);
  if (!record) {
    return NextResponse.json({ error: "Room not found" }, { status: 404 });
  }
  return NextResponse.json(toPublicView(record));
}
