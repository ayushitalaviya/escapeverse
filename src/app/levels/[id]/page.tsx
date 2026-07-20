"use client";

import { use, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { FloatingEmojis } from "@/components/game/floating-emojis";
import { ObstacleTrack } from "@/components/game/obstacle-track";
import { RopePath, type RopeNode } from "@/components/game/rope-path";
import { SceneSilhouette } from "@/components/game/scene-silhouette";
import { SceneBackdrop } from "@/components/game/scene-backdrop";
import { SceneParticles } from "@/components/game/scene-particles";
import { CrateReveal } from "@/components/game/crate-reveal";
import {
  SLOTS,
  SCENES,
  pickRandomQuestion,
  getSceneForLevel,
  getTierForScene,
  getNextScene,
  type QuestionDefinition,
} from "@/lib/game/campaign-levels";
import { checkCloseness, normalizeAnswer } from "@/lib/game/answer-closeness";
import { useCampaignStore } from "@/store/useCampaignStore";

const MAX_ATTEMPTS = 3;

// Rotates the puzzle card through five screen positions per scene (index 0-4)
// so tasks don't all sit dead-center on top of the backdrop. Only applies at
// md+ widths — small screens keep the normal centered stacked layout, since
// scattering to corners isn't usable on a narrow phone screen.
const SCATTER_POSITIONS = [
  "md:fixed md:left-10 md:top-36 md:w-[26rem]",
  "md:fixed md:right-10 md:top-36 md:w-[26rem]",
  "", // center: stays in normal document flow
  "md:fixed md:left-10 md:bottom-16 md:w-[26rem]",
  "md:fixed md:right-10 md:bottom-16 md:w-[26rem]",
];

const SOLVE_REMARKS = [
  "Nice work! 🎉",
  "Sharp thinking! ✨",
  "You crushed it! 💪",
  "Boom — solved! 🔥",
  "Brainy move! 🧠",
  "That's the way! 👏",
  "Cracked it! 🔓",
  "Smooth solve! 🌟",
];

const TASK_SECONDS = 120;

function formatClock(totalSeconds: number): string {
  const m = Math.floor(totalSeconds / 60);
  const s = totalSeconds % 60;
  return `${m}:${s.toString().padStart(2, "0")}`;
}

export default function LevelPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const levelId = Number(id);
  const router = useRouter();

  const unlockedLevelIds = useCampaignStore((s) => s.unlockedLevelIds);
  const solvedLevelIds = useCampaignStore((s) => s.solvedLevelIds);
  const revealedLevelIds = useCampaignStore((s) => s.revealedLevelIds);
  const markSolved = useCampaignStore((s) => s.markSolved);
  const markRevealed = useCampaignStore((s) => s.markRevealed);

  const slot = SLOTS.find((s) => s.id === levelId);
  const scene = slot ? getSceneForLevel(slot.id) : undefined;
  const tier = scene ? getTierForScene(scene.id) : undefined;

  const [value, setValue] = useState("");
  const [revealedHints, setRevealedHints] = useState<string[]>([]);
  const [wrong, setWrong] = useState(false);
  const [justSolved, setJustSolved] = useState(false);
  const [remark, setRemark] = useState(SOLVE_REMARKS[0]);
  const [answerRevealed, setAnswerRevealed] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(TASK_SECONDS);
  const [timedOut, setTimedOut] = useState(false);
  const [attempts, setAttempts] = useState(0);
  const [outOfTries, setOutOfTries] = useState(false);
  const [closeness, setCloseness] = useState<"correct" | "close" | "far" | null>(null);
  // A fresh question is drawn from the theme+difficulty pool every time this
  // slot is visited — null until the client-side effect below fills it in,
  // so server and first-paint markup never have to guess a random pick.
  const [question, setQuestion] = useState<QuestionDefinition | null>(null);

  useEffect(() => {
    setValue("");
    setRevealedHints([]);
    setWrong(false);
    setJustSolved(false);
    setAnswerRevealed(false);
    setSecondsLeft(TASK_SECONDS);
    setTimedOut(false);
    setAttempts(0);
    setOutOfTries(false);
    setCloseness(null);
  }, [levelId]);

  useEffect(() => {
    if (!slot) return;
    setQuestion(pickRandomQuestion(slot.sceneId, slot.difficulty));
  }, [levelId, slot]);

  const attemptOver =
    justSolved ||
    answerRevealed ||
    timedOut ||
    outOfTries ||
    solvedLevelIds.includes(levelId) ||
    revealedLevelIds.includes(levelId);

  useEffect(() => {
    if (attemptOver) return;
    if (secondsLeft <= 0) {
      setTimedOut(true);
      return;
    }
    const t = setTimeout(() => setSecondsLeft((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [secondsLeft, attemptOver]);

  // Prevent jumping ahead within a scene by editing the URL — bounce back to
  // the furthest task unlocked in THIS scene specifically.
  useEffect(() => {
    if (!scene || unlockedLevelIds.includes(levelId)) return;
    const furthestInScene = [...scene.levelIds].reverse().find((lId) => unlockedLevelIds.includes(lId));
    router.replace(`/levels/${furthestInScene ?? scene.levelIds[0]}`);
  }, [levelId, scene, unlockedLevelIds, router]);

  if (!slot || !scene || !tier) {
    return (
      <main className="flex flex-1 items-center justify-center text-muted-foreground">
        Level not found.
      </main>
    );
  }

  const alreadySolved = solvedLevelIds.includes(slot.id);
  const alreadyRevealed = revealedLevelIds.includes(slot.id);
  const sceneId = scene.id;
  const slotId = slot.id;
  const indexInScene = scene.levelIds.indexOf(slot.id);
  const taskNumber = indexInScene + 1;
  const isLastInScene = indexInScene === scene.levelIds.length - 1;
  const nextLevelIdInScene = isLastInScene ? null : scene.levelIds[indexInScene + 1];
  const nextScene = isLastInScene ? getNextScene(scene.id) : undefined;
  const routeAfterSolve = nextLevelIdInScene ? `/levels/${nextLevelIdInScene}` : `/levels/scene-complete/${sceneId}`;

  // Only two scenes are ever unlocked-and-unsolved across the whole campaign
  // at once. Finishing the last task of a scene refills that window by also
  // unlocking the scene two steps ahead (the immediate next scene is already
  // unlocked, either from the initial seed or a previous scene's completion).
  const nextIdsOnComplete: number[] = nextLevelIdInScene
    ? [nextLevelIdInScene]
    : (() => {
        const ids: number[] = [];
        if (nextScene) ids.push(nextScene.levelIds[0]);
        const sceneIndex = SCENES.findIndex((s) => s.id === scene.id);
        const windowTarget = SCENES[sceneIndex + 2];
        if (windowTarget) ids.push(windowTarget.levelIds[0]);
        return ids;
      })();

  function handleSubmit() {
    if (!value.trim() || !question) return;
    const correct = normalizeAnswer(value) === normalizeAnswer(question.answer);
    if (correct) {
      setWrong(false);
      setCloseness(null);
      setRemark(SOLVE_REMARKS[Math.floor(Math.random() * SOLVE_REMARKS.length)]);
      setJustSolved(true);
      markSolved(slotId, nextIdsOnComplete);
      setTimeout(() => {
        router.push(routeAfterSolve);
      }, 1400);
      return;
    }

    const nextAttempts = attempts + 1;
    setAttempts(nextAttempts);
    if (nextAttempts >= MAX_ATTEMPTS) {
      // Out of tries — reveal the answer and let the player move on, rather
      // than trapping them on a question they can no longer solve.
      setWrong(false);
      setOutOfTries(true);
      setAnswerRevealed(true);
      return;
    }
    setWrong(true);
    setCloseness(checkCloseness(value, question));
  }

  function handleHint() {
    if (!question) return;
    setRevealedHints((prev) => (prev.length < question.hints.length ? [...prev, question.hints[prev.length]] : prev));
  }

  function handleRestart() {
    setValue("");
    setWrong(false);
    setCloseness(null);
    setRevealedHints([]);
    setAnswerRevealed(false);
    setSecondsLeft(TASK_SECONDS);
    setTimedOut(false);
    setAttempts(0);
    setOutOfTries(false);
  }

  function handleContinue() {
    router.push(routeAfterSolve);
  }

  function handleRevealAnswer() {
    setAnswerRevealed(true);
  }

  function handleContinueAfterReveal() {
    markRevealed(slotId, nextIdsOnComplete);
    router.push(routeAfterSolve);
  }

  const tierRopeNodes: RopeNode[] = tier.sceneIds.map((sId) => {
    const s = SCENES.find((sc) => sc.id === sId)!;
    const sceneSolved = s.levelIds.every((lId) => solvedLevelIds.includes(lId));
    const sceneReachable = unlockedLevelIds.includes(s.levelIds[0]);
    // Only two scenes are ever unlocked-and-unsolved at once globally, so a
    // locked scene's real prerequisite is two scenes back in overall order —
    // not necessarily within this same tier.
    const globalIndex = SCENES.findIndex((sc) => sc.id === sId);
    const prevScene = SCENES[globalIndex - 2];
    return {
      id: s.id,
      icon: s.icon,
      label: s.name,
      href: `/levels/${s.levelIds[0]}`,
      state: sceneSolved ? "solved" : s.id === scene.id || sceneReachable ? "current" : "locked",
      lockedHint: prevScene ? `Complete ${prevScene.name} to unlock` : undefined,
    };
  });

  return (
    <main className="relative mx-auto flex w-full max-w-2xl flex-1 flex-col gap-6 px-6 py-10">
      <SceneBackdrop
        key={`${scene.slug}-${taskNumber}`}
        slug={scene.slug}
        taskNumber={taskNumber}
        fallback={<SceneSilhouette sceneId={scene.id} />}
      />
      <SceneParticles sceneId={scene.id} />
      <FloatingEmojis emojis={scene.floatingEmojis} />

      <header className="flex flex-col items-center gap-3 text-center">
        <Link
          href="/levels"
          className="self-start rounded-full border border-white/10 bg-black/40 px-3 py-1 text-xs text-cyan-300 backdrop-blur-md transition-colors hover:bg-black/55 hover:text-cyan-200"
        >
          ← Choose difficulty
        </Link>

        <div className="w-full rounded-3xl border border-white/10 bg-black/35 px-6 py-5 shadow-[0_0_60px_rgba(255,255,255,0.07)] backdrop-blur-xl">
          <p className="text-xs uppercase tracking-widest text-cyan-200/80">{tier.name} Tier</p>
          <h1 className="text-2xl font-bold text-white drop-shadow-md">{scene.name}</h1>
          <p className="mx-auto mt-1 max-w-md text-sm text-white/85 drop-shadow-sm">{scene.narrative}</p>

          <div className="mt-4">
            <RopePath nodes={tierRopeNodes} compact />
          </div>
          <div className="mt-3">
            <ObstacleTrack
              slots={SLOTS.filter((s) => scene.levelIds.includes(s.id))}
              solvedLevelIds={solvedLevelIds}
              revealedLevelIds={revealedLevelIds}
              currentLevelId={slot.id}
            />
          </div>
        </div>
      </header>

      <AnimatePresence mode="wait">
        <motion.div
          key={levelId}
          initial={{ opacity: 0, x: 28, scale: 0.98 }}
          animate={{ opacity: 1, x: 0, scale: 1 }}
          exit={{ opacity: 0, x: -28, scale: 0.98 }}
          transition={{ duration: 0.32, ease: "easeOut" }}
          className={`z-10 ${SCATTER_POSITIONS[indexInScene % SCATTER_POSITIONS.length]}`}
        >
          <CrateReveal sceneId={scene.id} replayKey={levelId}>
            <Card className="relative z-10 overflow-hidden border-white/10 bg-card/90 shadow-[0_8px_40px_rgba(0,0,0,0.5)] backdrop-blur-md">
              <CardHeader className="border-b border-white/5 pb-4">
                <CardTitle className="flex items-center justify-between gap-2 text-base">
                  <span>{question?.title ?? "Loading task…"}</span>
                  <Badge variant="secondary">
                    Task {taskNumber} of {scene.levelIds.length} · {slot.difficulty}
                  </Badge>
                </CardTitle>
                <Progress value={(taskNumber / scene.levelIds.length) * 100} className="mt-1" />
                <div className="flex justify-center gap-1 pt-1 text-lg" aria-label={`${scene.levelIds.filter((id) => solvedLevelIds.includes(id)).length} of ${scene.levelIds.length} tasks solved`}>
                  {scene.levelIds.map((id) => (
                    <motion.span
                      key={id}
                      animate={solvedLevelIds.includes(id) ? { scale: [0.6, 1.25, 1] } : {}}
                      transition={{ duration: 0.35 }}
                      className={solvedLevelIds.includes(id) ? "text-amber-400" : "text-white/15"}
                    >
                      {solvedLevelIds.includes(id) ? "★" : "☆"}
                    </motion.span>
                  ))}
                </div>
                {!attemptOver && (
                  <div className="flex items-center justify-between gap-2 pt-1">
                    <span className={`font-mono text-sm ${secondsLeft <= 20 ? "text-red-400" : "text-muted-foreground"}`}>
                      ⏱ {formatClock(secondsLeft)}
                    </span>
                    <Button variant="ghost" size="sm" onClick={handleRestart} className="h-6 px-2 text-xs text-muted-foreground">
                      🔄 Restart
                    </Button>
                  </div>
                )}
              </CardHeader>
              <CardContent className="space-y-4 pt-4">
                {!question ? (
                  <div className="h-16 animate-pulse rounded-md bg-muted/40" />
                ) : (
                  <>
                    <p className="whitespace-pre-line text-sm leading-relaxed text-foreground/90">{question.prompt}</p>

                    <AnimatePresence mode="wait">
                      {justSolved ? (
                        <motion.div
                          key="solved"
                          initial={{ opacity: 0, y: 8, scale: 0.9 }}
                          animate={{ opacity: 1, y: 0, scale: 1 }}
                          transition={{ type: "spring", stiffness: 260, damping: 18 }}
                          className="rounded-lg bg-emerald-500/10 px-4 py-3 text-center font-medium text-emerald-400"
                        >
                          {remark} Moving on…
                        </motion.div>
                      ) : alreadySolved ? (
                        <motion.div key="already" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex items-center gap-3">
                          <Badge className="bg-emerald-600">Solved</Badge>
                          <Button onClick={handleContinue}>Continue →</Button>
                        </motion.div>
                      ) : alreadyRevealed ? (
                        <motion.div
                          key="already-revealed"
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          className="flex items-center gap-3"
                        >
                          <Badge variant="secondary">Answer revealed</Badge>
                          <Button onClick={handleContinue}>Continue →</Button>
                        </motion.div>
                      ) : answerRevealed ? (
                        <motion.div key="reveal" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="space-y-3">
                          {outOfTries && (
                            <p className="text-sm font-medium text-red-400">❌ Out of tries — here's the answer:</p>
                          )}
                          <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 px-4 py-3">
                            <p className="text-xs uppercase tracking-wide text-amber-400/80">Answer</p>
                            <p className="text-lg font-semibold text-amber-300">{question.answer}</p>
                          </div>
                          <Button onClick={handleContinueAfterReveal}>Continue →</Button>
                        </motion.div>
                      ) : timedOut ? (
                        <motion.div
                          key="timedout"
                          initial={{ opacity: 0, scale: 0.9 }}
                          animate={{ opacity: 1, scale: 1 }}
                          transition={{ type: "spring", stiffness: 260, damping: 18 }}
                          className="space-y-3 rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-3 text-center"
                        >
                          <p className="font-medium text-red-400">⏰ Time's up!</p>
                          <p className="text-sm text-muted-foreground">Give it another shot.</p>
                          <Button onClick={handleRestart}>🔄 Try Again</Button>
                        </motion.div>
                      ) : (
                        <motion.div key="form" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-3">
                          <motion.div
                            className="flex gap-2"
                            animate={wrong ? { x: [0, -8, 8, -6, 6, -3, 3, 0] } : {}}
                            transition={{ duration: 0.4 }}
                          >
                            <Input
                              value={value}
                              onChange={(e) => setValue(e.target.value)}
                              onKeyDown={(e) => e.key === "Enter" && handleSubmit()}
                              placeholder="Your answer"
                              className="transition-shadow focus-visible:shadow-[0_0_0_3px_rgba(34,211,238,0.25)]"
                            />
                            <Button onClick={handleSubmit} disabled={!value.trim()}>
                              Submit
                            </Button>
                          </motion.div>
                          {wrong && (
                            <motion.p
                              initial={{ opacity: 0 }}
                              animate={{ opacity: 1 }}
                              className={`text-sm ${closeness === "close" ? "text-amber-400" : "text-red-400"}`}
                            >
                              {closeness === "close" ? "🔥 So close! You're on the right track." : "Not quite. Try again."}{" "}
                              <span className="text-muted-foreground">
                                ({attempts}/{MAX_ATTEMPTS} tries used)
                              </span>
                            </motion.p>
                          )}

                          {revealedHints.length > 0 && (
                            <ul className="space-y-1.5 rounded-md bg-muted/50 p-3 text-sm text-muted-foreground">
                              {revealedHints.map((hint, i) => (
                                <motion.li
                                  key={i}
                                  initial={{ opacity: 0, x: -8 }}
                                  animate={{ opacity: 1, x: 0 }}
                                  transition={{ delay: i * 0.05 }}
                                >
                                  💡 {hint}
                                </motion.li>
                              ))}
                            </ul>
                          )}

                          {revealedHints.length < question.hints.length ? (
                            <Button variant="ghost" size="sm" onClick={handleHint}>
                              Request hint ({revealedHints.length}/{question.hints.length} used)
                            </Button>
                          ) : (
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={handleRevealAnswer}
                              className="border-amber-500/40 text-amber-400"
                            >
                              👁 Reveal solution
                            </Button>
                          )}
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </>
                )}
              </CardContent>
            </Card>
          </CrateReveal>
        </motion.div>
      </AnimatePresence>
    </main>
  );
}
