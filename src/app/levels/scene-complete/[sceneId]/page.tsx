"use client";

import { use } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { ArrowRightIcon } from "@/components/ui/arrow-icon";
import { GameplayBackground, GameplayFx } from "@/components/game/gameplay-scenery";
import { getSceneVisual } from "@/lib/game/scene-visuals";
import { SCENES, getTierForScene, getNextScene } from "@/lib/game/campaign-levels";
import { sora, plexMono } from "@/lib/fonts";

export default function SceneCompletePage({ params }: { params: Promise<{ sceneId: string }> }) {
  const { sceneId } = use(params);
  const router = useRouter();

  const scene = SCENES.find((s) => s.id === Number(sceneId));
  const tier = scene ? getTierForScene(scene.id) : undefined;
  const nextScene = scene ? getNextScene(scene.id) : undefined;
  const crossesTier = nextScene && tier && nextScene.tierId !== tier.id;

  if (!scene || !tier) {
    return <main className="flex flex-1 items-center justify-center text-muted-foreground">Scene not found.</main>;
  }

  const sceneIndex = SCENES.findIndex((s) => s.id === scene.id);
  const visual = getSceneVisual(scene.slug);

  return (
    <div
      className={`${sora.variable} ${plexMono.variable}`}
      style={{
        position: "fixed", inset: 0, overflow: "hidden", background: "#07070A", color: "#ECEBF0",
        fontFamily: "var(--font-sora), system-ui, sans-serif",
        ["--acc" as string]: visual.acc,
      }}
    >
      <GameplayBackground envIndex={sceneIndex} />
      <GameplayFx mode={visual.mode} accent={visual.acc} />

      <div style={{ position: "absolute", top: 0, left: 0, right: 0, height: 60, zIndex: 12, display: "flex", alignItems: "center", gap: 12, padding: "0 22px", background: "linear-gradient(180deg, rgba(6,6,10,.72), rgba(6,6,10,0))" }}>
        <div style={{ width: 9, height: 9, transform: "rotate(45deg)", background: "var(--acc)", boxShadow: "0 0 14px var(--acc)" }} />
        <span style={{ fontFamily: "var(--font-plex-mono), monospace", fontSize: 10, letterSpacing: ".3em", textTransform: "uppercase", color: "rgba(236,235,240,.6)" }}>EscapeVerse</span>
      </div>

      <div style={{ position: "absolute", inset: 0, zIndex: 10, display: "flex", alignItems: "center", justifyContent: "center", padding: 20 }}>
        <motion.div
          initial={{ opacity: 0, y: 24, scale: 0.95 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ type: "spring", stiffness: 220, damping: 20 }}
          style={{ width: "min(92vw, 560px)" }}
        >
          <div style={{ position: "relative", padding: "40px 42px 36px", borderRadius: visual.art.rad, background: visual.art.bg, border: `1px solid ${visual.art.bd}`, boxShadow: "0 50px 120px rgba(0,0,0,.6), 0 0 70px rgba(200,180,140,.16), 0 0 0 1px rgba(255,255,255,.14) inset", color: visual.art.fg, textAlign: "center" }}>
            <div style={{ fontFamily: "var(--font-plex-mono), monospace", fontSize: 10, letterSpacing: ".3em", textTransform: "uppercase", opacity: 0.6 }}>
              {nextScene ? "Chapter Cleared" : "Campaign Cleared"}
            </div>

            <h1 style={{ margin: "16px 0 0", fontSize: "clamp(22px,3vw,30px)", fontWeight: 700, letterSpacing: "-0.02em", lineHeight: 1.2 }}>
              {nextScene ? `🎉 You escaped the ${scene.name}!` : "🏆 You completed the entire campaign!"}
            </h1>

            <p style={{ margin: "14px 0 0", fontSize: 14.5, lineHeight: 1.55, opacity: 0.75 }}>
              {crossesTier
                ? <>That&apos;s the whole <strong>{tier.name}</strong> tier cleared. Ready for something tougher?</>
                : nextScene
                  ? <>On to the next scene: {nextScene.name}.</>
                  : <>Every tier, every scene, all 35 tasks — done. That&apos;s every level available right now.</>}
            </p>

            <div style={{ marginTop: 28, display: "flex", flexWrap: "wrap", justifyContent: "center", gap: 12 }}>
              <button
                onClick={() => router.push(`/levels/${scene.levelIds[0]}`)}
                style={{
                  cursor: "pointer", padding: "14px 24px", borderRadius: 4, border: `1px solid ${visual.art.bd}`,
                  background: "rgba(0,0,0,.06)", color: "inherit", fontFamily: "var(--font-sora), sans-serif",
                  fontSize: 13.5, fontWeight: 600, letterSpacing: ".01em",
                }}
              >
                Replay {scene.name}
              </button>

              <button
                onClick={() => router.push("/levels")}
                style={{
                  cursor: "pointer", display: "inline-flex", alignItems: "center", gap: 8, padding: "14px 26px",
                  borderRadius: 4, border: 0, color: "#0B0A0F", fontFamily: "var(--font-sora), sans-serif",
                  fontSize: 13.5, fontWeight: 700, letterSpacing: ".01em",
                  background: "linear-gradient(100deg,#FFFFFF, var(--acc))",
                  boxShadow: "0 14px 44px color-mix(in oklab, var(--acc) 45%, transparent)",
                }}
              >
                {nextScene
                  ? crossesTier
                    ? `Continue to ${nextScene.name} (${getTierForScene(nextScene.id)?.name})`
                    : `Continue to ${nextScene.name}`
                  : "Return to the Hub"}
                <ArrowRightIcon />
              </button>
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
