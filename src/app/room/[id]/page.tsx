"use client";

import { use, useEffect, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Timer } from "@/components/game/timer";
import { PuzzlePanel } from "@/components/game/puzzle-panel";
import { NpcDialogue } from "@/components/game/npc-dialogue";
import { AreaNav } from "@/components/game/area-nav";
import { EndingScreen } from "@/components/game/ending-screen";
import { HowToPlay } from "@/components/game/how-to-play";
import { useRoomStore } from "@/store/useRoomStore";

export default function RoomPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const room = useRoomStore((s) => s.room);
  const loading = useRoomStore((s) => s.loading);
  const error = useRoomStore((s) => s.error);
  const pendingAction = useRoomStore((s) => s.pendingAction);
  const lastEvents = useRoomStore((s) => s.lastEvents);
  const score = useRoomStore((s) => s.score);
  const loadRoom = useRoomStore((s) => s.loadRoom);
  const move = useRoomStore((s) => s.move);
  const submitPuzzle = useRoomStore((s) => s.submitPuzzle);
  const requestHint = useRoomStore((s) => s.requestHint);
  const talkToNpc = useRoomStore((s) => s.talkToNpc);

  const [revealedHints, setRevealedHints] = useState<Record<string, string[]>>({});
  const [failedPuzzleId, setFailedPuzzleId] = useState<string | null>(null);
  const [processedEvents, setProcessedEvents] = useState(lastEvents);

  useEffect(() => {
    if (!room || room.id !== id) {
      loadRoom(id);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  // Fold newly-arrived events into local UI state (revealed hints, the last
  // failed puzzle) during render rather than in an effect, per React's
  // guidance for deriving state from a changed value without an extra pass.
  if (lastEvents !== processedEvents) {
    setProcessedEvents(lastEvents);
    let nextFailed: string | null = null;
    let nextRevealed = revealedHints;
    for (const event of lastEvents) {
      if (event.type === "hint_given") {
        nextRevealed = {
          ...nextRevealed,
          [event.puzzleId]: [...(nextRevealed[event.puzzleId] ?? []), event.hint],
        };
      }
      if (event.type === "puzzle_failed") {
        nextFailed = event.puzzleId;
      }
    }
    if (nextRevealed !== revealedHints) setRevealedHints(nextRevealed);
    setFailedPuzzleId(nextFailed);
  }

  if (loading && !room) {
    return <main className="flex flex-1 items-center justify-center text-muted-foreground">Generating room…</main>;
  }
  if (error && !room) {
    return <main className="flex flex-1 items-center justify-center text-red-400">{error}</main>;
  }
  if (!room) return null;

  const { definition, state } = room;
  const currentArea = definition.areas.find((a) => a.id === state.currentAreaId)!;
  const areaPuzzles = room.puzzles.filter((p) => p.areaId === currentArea.id);
  const areaNpcs = definition.npcs.filter((n) => n.areaId === currentArea.id);
  const ended = state.status !== "in_progress";
  const ending = definition.endings.find((e) => e.id === state.endingId);

  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-6 px-6 py-10">
      <header className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">{definition.theme}</h1>
          <p className="mt-1 max-w-md text-sm text-muted-foreground">{definition.briefing}</p>
        </div>
        {!ended && <Timer secondsRemaining={room.secondsRemaining} label={definition.timerLabel} />}
      </header>

      <div className="flex flex-wrap items-center gap-2">
        <Badge variant="secondary">{state.solvedPuzzleIds.length} solved</Badge>
        <Badge variant="secondary">{Object.values(state.hintsUsedByPuzzle).reduce((a, b) => a + b, 0)} hints used</Badge>
      </div>

      {!ended && <HowToPlay />}

      {ended ? (
        <EndingScreen ending={ending} score={score} escaped={state.status === "escaped"} />
      ) : (
        <>
          <section className="rounded-lg border border-border bg-card p-4">
            <h2 className="text-lg font-semibold">{currentArea.name}</h2>
            <p className="mt-1 text-sm text-foreground/80">{currentArea.description}</p>
          </section>

          <AreaNav room={definition} state={state} pending={pendingAction} onMove={move} />

          <div className="flex flex-col gap-4">
            {areaPuzzles.map((puzzle) => (
              <PuzzlePanel
                key={puzzle.id}
                puzzle={puzzle}
                solved={state.solvedPuzzleIds.includes(puzzle.id)}
                revealedHints={revealedHints[puzzle.id] ?? []}
                pending={pendingAction}
                lastFailed={failedPuzzleId === puzzle.id}
                onSubmit={(input) => submitPuzzle(puzzle.id, input)}
                onHint={() => requestHint(puzzle.id)}
              />
            ))}

            {areaNpcs.map((npc) => (
              <NpcDialogue
                key={npc.id}
                npc={npc}
                memory={state.npcMemory[npc.id]}
                pending={pendingAction}
                onSend={(message) => talkToNpc(npc.id, message)}
              />
            ))}
          </div>
        </>
      )}
    </main>
  );
}
