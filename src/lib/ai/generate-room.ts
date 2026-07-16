import { zodTextFormat } from "openai/helpers/zod";
import { getOpenAiClient, hasOpenAiKey, OPENAI_MODEL } from "./client";
import { GeneratedRoomSchema, type GeneratedRoom } from "./schemas";
import { buildMockRoom } from "@/lib/game/mock-room";
import type { RoomDefinition, ServerPuzzle } from "@/lib/game/types";
import type { RoomDifficulty, RoomMode } from "@/lib/game/params";

const SYSTEM_PROMPT = `You are the room designer for EscapeVerse, an escape-room game engine.
Generate a complete, self-contained escape room as structured data — no prose outside the schema.

Hard rules:
- Every area must be reachable: an area's entryDoorIds must all correspond to doors defined in "doors".
- Every door must be unlockable: either a puzzle's unlocksDoorId matches it, or an NPC's unlocksDoorId does, or startsLocked is false.
- Exactly one area has isStart=true and exactly one has isExit=true.
- Puzzles must be fully self-contained and solvable from the prompt text alone — for a Caesar cipher or Morse code puzzle, include the actual ciphertext and any needed key/shift directly in the prompt. Never reference an image, sound, or QR code (those puzzle types aren't supported yet).
- For each puzzle, set exactly one of textAnswer/sequenceAnswer (matching a single, unambiguous answer) and null the other.
- Hints must be ordered from a subtle nudge to a near-explicit clue, and must never simply restate the answer in the first hint.
- If you include an NPC, unlocksDoorId should be an emotionally/logically gated door — persona should describe clearly what kind of argument would and wouldn't convince them.
- Keep tone and difficulty consistent with the requested mode and difficulty.`;

function buildUserPrompt(params: { mode: RoomMode; difficulty: RoomDifficulty }): string {
  return `Generate a new escape room.\nMode: ${params.mode}\nDifficulty: ${params.difficulty}\nInclude 2-4 puzzles and at most one NPC. Give it a fresh theme and story each time.`;
}

function toDomain(generated: GeneratedRoom): { definition: RoomDefinition; puzzles: ServerPuzzle[] } {
  const definition: RoomDefinition = {
    theme: generated.theme,
    briefing: generated.briefing,
    timerLabel: generated.timerLabel,
    areas: generated.areas.map((a) => ({ ...a })),
    doors: generated.doors.map((d) => ({ ...d })),
    npcs: generated.npcs.map((n) => ({
      ...n,
      unlocksDoorId: n.unlocksDoorId ?? undefined,
    })),
    endings: generated.endings,
  };

  const puzzles: ServerPuzzle[] = generated.puzzles.map((p) => {
    const isSequence = Boolean(p.sequenceAnswer && p.sequenceAnswer.length > 0);
    return {
      id: p.id,
      type: p.type,
      areaId: p.areaId,
      unlocksDoorId: p.unlocksDoorId ?? undefined,
      prompt: p.prompt,
      answerFormat: isSequence ? "sequence" : "text",
      solution: isSequence
        ? { kind: "sequence", answer: p.sequenceAnswer! }
        : { kind: "text", answer: p.textAnswer ?? "" },
      hints: p.hints,
    };
  });

  return { definition, puzzles };
}

export async function generateRoom(params: {
  mode: RoomMode;
  difficulty: RoomDifficulty;
}): Promise<{ definition: RoomDefinition; puzzles: ServerPuzzle[] }> {
  if (!hasOpenAiKey()) {
    return buildMockRoom();
  }

  try {
    const client = getOpenAiClient();
    const response = await client.responses.parse({
      model: OPENAI_MODEL,
      instructions: SYSTEM_PROMPT,
      input: buildUserPrompt(params),
      text: { format: zodTextFormat(GeneratedRoomSchema, "escape_room") },
    });

    if (!response.output_parsed) {
      throw new Error("AI room generation returned no parsed output");
    }
    return toDomain(response.output_parsed);
  } catch (err) {
    console.error("[generateRoom] falling back to mock room:", err);
    return buildMockRoom();
  }
}
