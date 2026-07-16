// Mirrors the Prisma RoomMode / RoomDifficulty enums (prisma/schema.prisma).
// Kept as plain literal unions here so app code doesn't depend on a
// generated Prisma client existing yet — Phase 1 runs on the in-memory
// room-store, not the database.
export const ROOM_MODES = ["SOLO", "MULTIPLAYER", "SPEED", "DAILY", "ENDLESS"] as const;
export type RoomMode = (typeof ROOM_MODES)[number];

export const ROOM_DIFFICULTIES = ["EASY", "MEDIUM", "HARD", "NIGHTMARE"] as const;
export type RoomDifficulty = (typeof ROOM_DIFFICULTIES)[number];

export const DIFFICULTY_TIME_LIMIT_SECS: Record<RoomDifficulty, number> = {
  EASY: 20 * 60,
  MEDIUM: 15 * 60,
  HARD: 10 * 60,
  NIGHTMARE: 7 * 60,
};
