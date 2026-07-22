import { create } from "zustand";
import { persist } from "zustand/middleware";
import { SCENES } from "@/lib/game/campaign-levels";

// One shared hint budget for the entire 35-task campaign — not per level —
// so hints can't be used as a substitute for actually solving levels. Once
// it's spent, no level in the game can offer a hint again.
export const TOTAL_GAME_HINTS = 8;

type CampaignState = {
  solvedLevelIds: number[];
  /** Tasks completed by revealing the answer after exhausting all hints —
   * tracked separately from solvedLevelIds so they never show a clean
   * "solved" checkmark, even though they still unlock further progress. */
  revealedLevelIds: number[];
  /** Levels directly reachable without redirect. Only two scenes are ever
   * unlocked-and-unsolved at once across the whole campaign; finishing
   * (solving or revealing) one opens the next scene in line, keeping the
   * window at two. */
  unlockedLevelIds: number[];
  /** Hints left in the shared campaign-wide budget. */
  hintsRemaining: number;
  markSolved: (id: number, nextIds: number[]) => void;
  markRevealed: (id: number, nextIds: number[]) => void;
  spendHint: () => void;
  reset: () => void;
};

function initialUnlocked(): number[] {
  return SCENES.slice(0, 2).map((scene) => scene.levelIds[0]);
}

export const useCampaignStore = create<CampaignState>()(
  persist(
    (set) => ({
      solvedLevelIds: [],
      revealedLevelIds: [],
      unlockedLevelIds: initialUnlocked(),
      hintsRemaining: TOTAL_GAME_HINTS,
      markSolved: (id, nextIds) =>
        set((s) => ({
          solvedLevelIds: s.solvedLevelIds.includes(id) ? s.solvedLevelIds : [...s.solvedLevelIds, id],
          unlockedLevelIds: [...new Set([...s.unlockedLevelIds, ...nextIds])],
        })),
      markRevealed: (id, nextIds) =>
        set((s) => ({
          revealedLevelIds: s.revealedLevelIds.includes(id) ? s.revealedLevelIds : [...s.revealedLevelIds, id],
          unlockedLevelIds: [...new Set([...s.unlockedLevelIds, ...nextIds])],
        })),
      spendHint: () => set((s) => ({ hintsRemaining: Math.max(0, s.hintsRemaining - 1) })),
      reset: () =>
        set({
          solvedLevelIds: [],
          revealedLevelIds: [],
          unlockedLevelIds: initialUnlocked(),
          hintsRemaining: TOTAL_GAME_HINTS,
        }),
    }),
    { name: "escapeverse-campaign-v5" },
  ),
);
