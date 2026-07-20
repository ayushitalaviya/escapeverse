import { create } from "zustand";
import { persist } from "zustand/middleware";
import { SCENES } from "@/lib/game/campaign-levels";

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
  markSolved: (id: number, nextIds: number[]) => void;
  markRevealed: (id: number, nextIds: number[]) => void;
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
      reset: () => set({ solvedLevelIds: [], revealedLevelIds: [], unlockedLevelIds: initialUnlocked() }),
    }),
    { name: "escapeverse-campaign-v4" },
  ),
);
