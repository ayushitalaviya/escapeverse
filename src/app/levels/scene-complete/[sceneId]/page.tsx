"use client";

import { use } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ArrowRightIcon } from "@/components/ui/arrow-icon";
import { FloatingEmojis } from "@/components/game/floating-emojis";
import { SceneSilhouette } from "@/components/game/scene-silhouette";
import { SceneBackdrop } from "@/components/game/scene-backdrop";
import { SceneParticles } from "@/components/game/scene-particles";
import { SCENES, getTierForScene, getNextScene } from "@/lib/game/campaign-levels";
import { useCampaignStore } from "@/store/useCampaignStore";

const FALLBACK_CELEBRATION_EMOJIS = ["🎉", "🏆", "✨", "🎊", "🥳"];

export default function SceneCompletePage({ params }: { params: Promise<{ sceneId: string }> }) {
  const { sceneId } = use(params);
  const router = useRouter();
  const reset = useCampaignStore((s) => s.reset);

  const scene = SCENES.find((s) => s.id === Number(sceneId));
  const tier = scene ? getTierForScene(scene.id) : undefined;
  const nextScene = scene ? getNextScene(scene.id) : undefined;
  const crossesTier = nextScene && tier && nextScene.tierId !== tier.id;

  if (!scene || !tier) {
    return <main className="flex flex-1 items-center justify-center text-muted-foreground">Scene not found.</main>;
  }

  return (
    <main className="relative mx-auto flex w-full max-w-2xl flex-1 flex-col items-center justify-center gap-6 px-6 py-10 text-center">
      <SceneBackdrop
        slug={scene.slug}
        taskNumber={scene.levelIds.length}
        fallback={<SceneSilhouette sceneId={scene.id} />}
      />
      <SceneParticles sceneId={scene.id} />
      <FloatingEmojis emojis={scene.floatingEmojis.length ? scene.floatingEmojis : FALLBACK_CELEBRATION_EMOJIS} />

      <motion.div
        initial={{ opacity: 0, y: 24, scale: 0.95 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ type: "spring", stiffness: 220, damping: 20 }}
      >
      <Card className="relative z-10 border-white/10 bg-card/90 shadow-[0_8px_40px_rgba(0,0,0,0.5)] backdrop-blur-md">
        <CardHeader>
          <CardTitle className="text-2xl drop-shadow-md">
            {nextScene ? `🎉 You escaped the ${scene.name}!` : `🏆 You completed the entire campaign!`}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {crossesTier ? (
            <p className="text-sm text-foreground/80">
              That&apos;s the whole <strong>{tier.name}</strong> tier cleared. Ready for something tougher?
            </p>
          ) : nextScene ? (
            <p className="text-sm text-foreground/80">On to the next scene: {nextScene.name}.</p>
          ) : (
            <p className="text-sm text-foreground/80">
              Every tier, every scene, all 35 tasks — done. That&apos;s every level available right now.
            </p>
          )}

          <div className="flex flex-wrap justify-center gap-3">
            <Button variant="outline" onClick={() => router.push(`/levels/${scene.levelIds[0]}`)}>
              Replay {scene.name}
            </Button>
            {nextScene ? (
              <Button onClick={() => router.push(`/levels/${nextScene.levelIds[0]}`)} className="gap-1.5">
                {crossesTier
                  ? `Continue to ${nextScene.name} (${getTierForScene(nextScene.id)?.name})`
                  : `Continue to ${nextScene.name}`}
                <ArrowRightIcon />
              </Button>
            ) : (
              <Button
                onClick={() => {
                  reset();
                  router.push("/levels/1");
                }}
              >
                Play again from the start
              </Button>
            )}
          </div>
        </CardContent>
      </Card>
      </motion.div>
    </main>
  );
}
