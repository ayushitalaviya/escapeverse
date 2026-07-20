"use client";

import { useMemo } from "react";
import { motion } from "framer-motion";
import { RopePath, type RopeNode } from "@/components/game/rope-path";
import { Progress } from "@/components/ui/progress";
import { TIERS, SCENES, SLOTS } from "@/lib/game/campaign-levels";
import { useCampaignStore } from "@/store/useCampaignStore";

// Deterministic starfield — index-derived positions, not Math.random, so
// server and client render identical markup on first paint.
function Starfield() {
  const stars = useMemo(
    () =>
      Array.from({ length: 60 }, (_, i) => ({
        key: i,
        left: (i * 37) % 100,
        top: (i * 53) % 100,
        size: 1 + (i % 3),
        delay: (i % 10) * 0.4,
      })),
    [],
  );
  return (
    <div aria-hidden className="fixed inset-0 -z-20 overflow-hidden bg-gradient-to-b from-[#0a0b1a] via-[#0d0a1f] to-black">
      {stars.map((s) => (
        <motion.span
          key={s.key}
          className="absolute rounded-full bg-white"
          style={{ left: `${s.left}%`, top: `${s.top}%`, width: s.size, height: s.size }}
          animate={{ opacity: [0.15, 0.9, 0.15] }}
          transition={{ duration: 3 + (s.key % 4), delay: s.delay, repeat: Infinity, ease: "easeInOut" }}
        />
      ))}
      <div className="absolute left-1/2 top-0 h-[40rem] w-[40rem] -translate-x-1/2 rounded-full bg-cyan-500/10 blur-[120px]" />
    </div>
  );
}

export default function ChooseDifficultyPage() {
  const solvedLevelIds = useCampaignStore((s) => s.solvedLevelIds);
  const unlockedLevelIds = useCampaignStore((s) => s.unlockedLevelIds);

  const totalLevels = SLOTS.length;
  const clearedLevels = solvedLevelIds.length;

  const nodes: RopeNode[] = SCENES.map((scene, i) => {
    const solved = scene.levelIds.every((id) => solvedLevelIds.includes(id));
    const reachable = unlockedLevelIds.includes(scene.levelIds[0]);
    // Only two scenes are ever unlocked-and-unsolved at once: the first two
    // scenes to start, then finishing scene N opens scene N+2 (N+1 is
    // already open). So a locked scene's actual prerequisite is two scenes
    // back, not the one immediately before it.
    const prereqScene = SCENES[i - 2];
    return {
      id: scene.id,
      icon: scene.icon,
      label: scene.name,
      href: `/levels/${scene.levelIds[0]}`,
      state: solved ? "solved" : reachable ? "current" : "locked",
      caption: TIERS.find((t) => t.sceneIds.includes(scene.id))?.name,
      lockedHint: prereqScene ? `Complete ${prereqScene.name} to unlock` : undefined,
    };
  });

  return (
    <main className="relative mx-auto flex w-full max-w-4xl flex-1 flex-col items-center justify-center gap-8 px-6 py-16">
      <Starfield />

      <div className="w-full max-w-2xl rounded-3xl border border-white/10 bg-black/35 px-8 py-8 text-center shadow-[0_0_70px_rgba(103,232,249,0.08)] backdrop-blur-xl">
        <h1 className="text-3xl font-bold tracking-tight text-white drop-shadow-md">Choose your difficulty</h1>
        <p className="mt-2 text-muted-foreground">
          Follow the rope room to room. Only two rooms are ever open at once — clear one and the next unlocks.
        </p>

        <div className="mx-auto mt-5 max-w-sm">
          <div className="flex items-center justify-between text-xs text-cyan-200/80">
            <span>Levels cleared</span>
            <span className="font-mono">
              {clearedLevels} / {totalLevels}
            </span>
          </div>
          <Progress value={(clearedLevels / totalLevels) * 100} className="mt-1" />
        </div>
      </div>

      <RopePath nodes={nodes} />

      <div className="flex flex-wrap items-center justify-center gap-4 rounded-full border border-white/10 bg-black/30 px-5 py-2 text-xs leading-none text-muted-foreground backdrop-blur-md">
        <span className="flex items-center gap-1.5 leading-none">
          <span className="h-3 w-3 shrink-0 rounded-full border-2 border-emerald-500 bg-emerald-500/15" />
          <span>Cleared</span>
        </span>
        <span className="flex items-center gap-1.5 leading-none">
          <span className="h-3 w-3 shrink-0 rounded-full border-2 border-cyan-400 bg-cyan-400/15" />
          <span>Playable now</span>
        </span>
        <span className="flex items-center gap-1.5 leading-none">
          <span className="h-3 w-3 shrink-0 rounded-full border-2 border-white/15 bg-white/5 opacity-60" />
          <span>Locked</span>
        </span>
      </div>
    </main>
  );
}
