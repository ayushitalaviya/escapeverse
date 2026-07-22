"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";

// Themed "container" that visually breaks open — lid flies off, a dust/energy
// puff bursts — and the puzzle card scales up out of it. Callers should
// render this with `key={levelId}` (or similar) so a fresh instance mounts —
// and thus replays — for every new level, rather than resetting via effect.
const CONTAINERS: Record<number, { box: string; lid: string; edge: string; puff: string }> = {
  1: { box: "#2b1b3d", lid: "#3d2a52", edge: "#150d20", puff: "#a78bfa" }, // Haunted Mansion: old coffin-crate
  2: { box: "#6b4423", lid: "#8a5a2e", edge: "#402910", puff: "#fde68a" }, // Pirate Ship: treasure chest
  3: { box: "#37474f", lid: "#546e7a", edge: "#1c2529", puff: "#67e8f9" }, // Space Station: supply crate
  4: { box: "#3e5c3a", lid: "#567a4e", edge: "#223420", puff: "#bef264" }, // Jungle: vine-wrapped chest
  5: { box: "#0f2a30", lid: "#14424a", edge: "#071518", puff: "#5eead4" }, // Cyber City: tech container
  6: { box: "#5c4a2e", lid: "#7a6640", edge: "#382c1a", puff: "#fcd34d" }, // Detective: evidence box
  7: { box: "#3d1f57", lid: "#5b2f7a", edge: "#24123b", puff: "#e9d5ff" }, // Time Travel: temporal capsule
};

export function CrateReveal({ sceneId, children }: { sceneId: number; children: React.ReactNode }) {
  const colors = CONTAINERS[sceneId] ?? CONTAINERS[1];
  const [opened, setOpened] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => setOpened(true), 650);
    return () => clearTimeout(t);
  }, []);

  return (
    <div className="relative">
      <AnimatePresence>
        {!opened && (
          <motion.div
            key="crate"
            className="pointer-events-none absolute inset-x-0 top-0 z-20 flex justify-center pt-6"
            exit={{ opacity: 0, transition: { duration: 0.25 } }}
          >
            <div className="relative h-[110px] w-[150px]">
              <motion.div
                className="absolute h-20 w-24 rounded-full blur-xl"
                style={{ backgroundColor: colors.puff, left: "50%", top: "35%", translateX: "-50%", translateY: "-50%" }}
                initial={{ scale: 0, opacity: 0.7 }}
                animate={{ scale: 2.1, opacity: 0 }}
                transition={{ duration: 0.55, delay: 0.35 }}
              />
              <svg width="150" height="110" viewBox="0 0 150 110" className="absolute inset-0">
                <rect x="10" y="42" width="130" height="60" rx="4" fill={colors.box} stroke={colors.edge} strokeWidth="4" />
                <line x1="50" y1="42" x2="50" y2="102" stroke={colors.edge} strokeWidth="2" />
                <line x1="100" y1="42" x2="100" y2="102" stroke={colors.edge} strokeWidth="2" />
              </svg>
              <motion.svg
                width="150"
                height="30"
                viewBox="0 0 150 30"
                className="absolute left-0 top-[34px]"
                style={{ transformOrigin: "10px 8px" }}
                initial={{ rotate: 0, x: 0, y: 0, opacity: 1 }}
                animate={{ rotate: -115, x: -34, y: -8, opacity: 0 }}
                transition={{ duration: 0.45, delay: 0.35, ease: "easeOut" }}
              >
                <rect x="6" y="4" width="138" height="20" rx="4" fill={colors.lid} stroke={colors.edge} strokeWidth="4" />
              </motion.svg>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <motion.div
        initial={{ scale: 0.35, opacity: 0, y: 24 }}
        animate={opened ? { scale: 1, opacity: 1, y: 0 } : { scale: 0.35, opacity: 0, y: 24 }}
        transition={{ type: "spring", stiffness: 220, damping: 20 }}
      >
        {children}
      </motion.div>
    </div>
  );
}
