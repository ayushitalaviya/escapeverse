import { z } from "zod";
import { AI_GENERATABLE_PUZZLE_TYPES } from "@/lib/game/types";

const AreaGenSchema = z.object({
  id: z.string(),
  name: z.string(),
  description: z.string(),
  isStart: z.boolean(),
  isExit: z.boolean(),
  entryDoorIds: z.array(z.string()),
});

const DoorGenSchema = z.object({
  id: z.string(),
  name: z.string(),
  leadsToAreaId: z.string(),
  startsLocked: z.boolean(),
});

const NpcGenSchema = z.object({
  id: z.string(),
  name: z.string(),
  areaId: z.string(),
  persona: z.string(),
  greeting: z.string(),
  unlocksDoorId: z.string().nullable(),
});

const EndingGenSchema = z.object({
  id: z.string(),
  kind: z.enum(["success", "failure"]),
  title: z.string(),
  narrative: z.string(),
});

// OpenAI structured outputs require a fixed shape — no true unions with
// differing keys — so both answer fields are present and the unused one is
// null. lib/ai/generate-room.ts collapses this into PuzzleSolution.
const PuzzleGenSchema = z.object({
  id: z.string(),
  type: z.enum(AI_GENERATABLE_PUZZLE_TYPES),
  areaId: z.string(),
  unlocksDoorId: z.string().nullable(),
  prompt: z.string(),
  textAnswer: z.string().nullable(),
  sequenceAnswer: z.array(z.string()).nullable(),
  hints: z.array(z.string()).min(2).max(4),
});

export const GeneratedRoomSchema = z.object({
  theme: z.string(),
  briefing: z.string(),
  timerLabel: z.string(),
  areas: z.array(AreaGenSchema).min(2).max(5),
  doors: z.array(DoorGenSchema).min(1).max(4),
  npcs: z.array(NpcGenSchema).max(2),
  endings: z.array(EndingGenSchema).min(2).max(3),
  puzzles: z.array(PuzzleGenSchema).min(2).max(6),
});

export type GeneratedRoom = z.infer<typeof GeneratedRoomSchema>;

export const JudgeVerdictSchema = z.object({
  convinced: z.boolean(),
  reply: z.string(),
});

export type JudgeVerdict = z.infer<typeof JudgeVerdictSchema>;
