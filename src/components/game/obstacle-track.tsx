"use client";

import { AnimatePresence, motion } from "framer-motion";
import type { SlotDefinition } from "@/lib/game/campaign-levels";

// One tile per task slot in the current scene. A tile "clears" — obstacle
// emoji puffs away, cleared emoji pops in — the moment its slot id appears in
// solvedLevelIds. Revealed-not-solved tasks get their own amber "peeked" look
// instead of the green solved ring, since revealing the answer shouldn't
// read the same as genuinely solving it.
export function ObstacleTrack({
  slots,
  solvedLevelIds,
  revealedLevelIds,
  currentLevelId,
}: {
  slots: SlotDefinition[];
  solvedLevelIds: number[];
  revealedLevelIds: number[];
  currentLevelId: number;
}) {
  return (
    <div className="flex justify-center gap-1.5 sm:gap-3">
      {slots.map((slot) => {
        const solved = solvedLevelIds.includes(slot.id);
        const revealed = !solved && revealedLevelIds.includes(slot.id);
        const cleared = solved || revealed;
        const isCurrent = slot.id === currentLevelId;
        return (
          <div
            key={slot.id}
            title={revealed ? `${slot.difficulty} (revealed)` : slot.difficulty}
            className={`flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-xl border text-base opacity-100 transition-all duration-300 sm:h-14 sm:w-14 sm:text-2xl ${
              solved
                ? "border-emerald-500/60 bg-emerald-500/10"
                : revealed
                  ? "border-amber-500/50 bg-amber-500/10"
                  : isCurrent
                    ? "border-cyan-400 bg-cyan-400/10 shadow-[0_0_14px_rgba(34,211,238,0.45)]"
                    : "border-white/25 bg-black/40 grayscale"
            }`}
          >
            <AnimatePresence mode="wait" initial={false}>
              <motion.span
                key={cleared ? "cleared" : "obstacle"}
                initial={{ scale: 0, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 1.4, opacity: 0 }}
                transition={{ duration: 0.35 }}
                className="relative"
              >
                {cleared ? slot.clearedEmoji : slot.obstacleEmoji}
                {revealed && (
                  <span
                    className="absolute -right-2 -top-2 flex h-4 w-4 items-center justify-center rounded-full bg-red-500 text-[10px] font-bold text-white"
                    title="Answer was revealed, not solved by you"
                  >
                    ✗
                  </span>
                )}
              </motion.span>
            </AnimatePresence>
          </div>
        );
      })}
    </div>
  );
}
