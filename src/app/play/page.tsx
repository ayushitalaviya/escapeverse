"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useRoomStore } from "@/store/useRoomStore";
import { ROOM_DIFFICULTIES, type RoomDifficulty } from "@/lib/game/params";

const MODES: { id: "SOLO" | "SPEED" | "MULTIPLAYER" | "DAILY" | "ENDLESS"; label: string; description: string; enabled: boolean }[] = [
  { id: "SOLO", label: "Solo", description: "Beat the room at your own pace.", enabled: true },
  { id: "SPEED", label: "Speed Mode", description: "5-minute rooms.", enabled: true },
  { id: "DAILY", label: "Daily Escape", description: "Same room for everyone. Coming soon.", enabled: false },
  { id: "MULTIPLAYER", label: "Multiplayer", description: "Join with friends via room code. Coming soon.", enabled: false },
  { id: "ENDLESS", label: "Endless", description: "AI keeps generating rooms. Coming soon.", enabled: false },
];

export default function PlayPage() {
  const router = useRouter();
  const createRoom = useRoomStore((s) => s.createRoom);
  const loading = useRoomStore((s) => s.loading);
  const error = useRoomStore((s) => s.error);

  const [mode, setMode] = useState<(typeof MODES)[number]["id"]>("SOLO");
  const [difficulty, setDifficulty] = useState<RoomDifficulty>("MEDIUM");

  const handleStart = async () => {
    const effectiveMode = mode === "SPEED" ? "SPEED" : "SOLO";
    const id = await createRoom(effectiveMode, mode === "SPEED" ? "HARD" : difficulty);
    router.push(`/room/${id}`);
  };

  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-8 px-6 py-16">
      <h1 className="text-3xl font-bold">Choose your mode</h1>

      <div className="grid gap-3 sm:grid-cols-2">
        {MODES.map((m) => (
          <Card
            key={m.id}
            className={`cursor-pointer transition-colors ${
              mode === m.id ? "border-cyan-400" : ""
            } ${!m.enabled ? "opacity-50" : ""}`}
            onClick={() => m.enabled && setMode(m.id)}
          >
            <CardHeader>
              <CardTitle className="flex items-center justify-between text-base">
                {m.label}
                {!m.enabled && <Badge variant="secondary">Soon</Badge>}
              </CardTitle>
              <CardDescription>{m.description}</CardDescription>
            </CardHeader>
          </Card>
        ))}
      </div>

      {mode !== "SPEED" && (
        <div className="flex flex-col gap-2">
          <span className="text-sm text-muted-foreground">Difficulty</span>
          <div className="flex gap-2">
            {ROOM_DIFFICULTIES.map((d) => (
              <Button
                key={d}
                variant={difficulty === d ? "default" : "outline"}
                size="sm"
                onClick={() => setDifficulty(d)}
              >
                {d}
              </Button>
            ))}
          </div>
        </div>
      )}

      {error && <p className="text-sm text-red-400">{error}</p>}

      <Button size="lg" onClick={handleStart} disabled={loading}>
        {loading ? "Generating room…" : "Generate room"}
      </Button>
    </main>
  );
}
