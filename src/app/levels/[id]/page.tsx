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
import { ArrowLeftIcon, ArrowRightIcon } from "@/components/ui/arrow-icon";
import { StarIcon } from "@/components/ui/star-icon";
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
  getExplanation,
  type QuestionDefinition,
  type SlotDefinition,
} from "@/lib/game/campaign-levels";
import { checkCloseness, normalizeAnswer } from "@/lib/game/answer-closeness";
import { useCampaignStore, TOTAL_GAME_HINTS } from "@/store/useCampaignStore";

// 3 stars = 6 total chances, spent only on wrong answers (1 chance each).
// Hitting 0 auto-reveals the answer and moves on. Hints are NOT paid for
// with chances — they draw from a small shared budget for the whole
// campaign (see TOTAL_GAME_HINTS in useCampaignStore), so players can't
// just hint their way through every level.
const TOTAL_CHANCES = 6;
const WRONG_COST = 1;
const TOTAL_STARS = 3;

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
  const hintsRemaining = useCampaignStore((s) => s.hintsRemaining);
  const markSolved = useCampaignStore((s) => s.markSolved);
  const markRevealed = useCampaignStore((s) => s.markRevealed);
  const spendHint = useCampaignStore((s) => s.spendHint);

  const slot = SLOTS.find((s) => s.id === levelId);
  const scene = slot ? getSceneForLevel(slot.id) : undefined;
  const tier = scene ? getTierForScene(scene.id) : undefined;

  // Prevent jumping ahead by editing the URL — for a level whose id isn't
  // directly unlocked, only clamp within the SAME scene if that scene is
  // itself reachable (its first task is unlocked). If the whole scene is
  // still locked, clamping within it would still render a live, answerable
  // task from a scene the player was never meant to reach — so bounce out
  // to any genuinely unlocked level instead.
  useEffect(() => {
    if (!scene || unlockedLevelIds.includes(levelId)) return;
    const sceneReachable = unlockedLevelIds.includes(scene.levelIds[0]);
    if (sceneReachable) {
      const furthestInScene = [...scene.levelIds].reverse().find((lId) => unlockedLevelIds.includes(lId));
      router.replace(`/levels/${furthestInScene ?? scene.levelIds[0]}`);
      return;
    }
    router.replace(`/levels/${Math.max(...unlockedLevelIds)}`);
  }, [levelId, scene, unlockedLevelIds, router]);

  if (!slot || !scene || !tier) {
    return (
      <main className="flex flex-1 items-center justify-center text-muted-foreground">
        Level not found.
      </main>
    );
  }

  // The redirect effect above only fires after this render, so an unlocked
  // id must never reach the interactive TaskCard below — otherwise a locked
  // scene's task would render live and answerable for one frame (or longer,
  // for anyone scripting requests) before the redirect lands.
  if (!unlockedLevelIds.includes(levelId)) {
    return (
      <main className="flex flex-1 items-center justify-center text-muted-foreground">
        Redirecting…
      </main>
    );
  }

  const alreadySolved = solvedLevelIds.includes(slot.id);
  const alreadyRevealed = revealedLevelIds.includes(slot.id);
  const sceneId = scene.id;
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
          className="inline-flex items-center gap-1.5 self-start rounded-full border border-white/10 bg-black/40 px-3 py-1 text-xs text-cyan-300 backdrop-blur-md transition-colors hover:bg-black/55 hover:text-cyan-200"
        >
          <ArrowLeftIcon /> Choose difficulty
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
          className="z-10"
        >
          <TaskCard
            key={levelId}
            slot={slot}
            sceneId={scene.id}
            taskNumber={taskNumber}
            totalTasks={scene.levelIds.length}
            alreadySolved={alreadySolved}
            alreadyRevealed={alreadyRevealed}
            nextIdsOnComplete={nextIdsOnComplete}
            routeAfterSolve={routeAfterSolve}
            markSolved={markSolved}
            markRevealed={markRevealed}
            hintsRemaining={hintsRemaining}
            spendHint={spendHint}
          />
        </motion.div>
      </AnimatePresence>
    </main>
  );
}

// Rendered with `key={levelId}` by the parent, so every new task gets a truly
// fresh mount — all local state (form value, hints, timer, chances...) starts
// clean via useState's initial values, with no manual "reset on change" effect
// needed at all.
function TaskCard({
  slot,
  sceneId,
  taskNumber,
  totalTasks,
  alreadySolved,
  alreadyRevealed,
  nextIdsOnComplete,
  routeAfterSolve,
  markSolved,
  markRevealed,
  hintsRemaining,
  spendHint,
}: {
  slot: SlotDefinition;
  sceneId: number;
  taskNumber: number;
  totalTasks: number;
  alreadySolved: boolean;
  alreadyRevealed: boolean;
  nextIdsOnComplete: number[];
  routeAfterSolve: string;
  markSolved: (id: number, nextIds: number[]) => void;
  markRevealed: (id: number, nextIds: number[]) => void;
  hintsRemaining: number;
  spendHint: () => void;
}) {
  const router = useRouter();

  const [value, setValue] = useState("");
  const [revealedHints, setRevealedHints] = useState<string[]>([]);
  const [wrong, setWrong] = useState(false);
  const [justSolved, setJustSolved] = useState(false);
  const [remark, setRemark] = useState(SOLVE_REMARKS[0]);
  const [answerRevealed, setAnswerRevealed] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(TASK_SECONDS);
  const [chances, setChances] = useState(TOTAL_CHANCES);
  const [outOfChances, setOutOfChances] = useState(false);
  const [closeness, setCloseness] = useState<"correct" | "close" | "far" | null>(null);
  // A fresh question is drawn from the theme+difficulty pool once per mount
  // (i.e. once per task, since the parent keys this component by levelId) —
  // null until the client-side effect below fills it in, so server and
  // first-paint markup never have to guess a random pick.
  const [question, setQuestion] = useState<QuestionDefinition | null>(null);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- intentionally client-only: picking here during render would desync from the server-rendered markup and trigger a hydration mismatch.
    setQuestion(pickRandomQuestion(slot.sceneId, slot.difficulty));
  }, [slot]);

  // timedOut is derived, not stored — it's just "ran out the clock without
  // otherwise resolving," so it can never drift out of sync with the clock.
  const resolvedOtherwise = justSolved || answerRevealed || outOfChances || alreadySolved || alreadyRevealed;
  const timedOut = !resolvedOtherwise && secondsLeft <= 0;
  const attemptOver = resolvedOtherwise || timedOut;

  useEffect(() => {
    if (attemptOver || secondsLeft <= 0) return;
    const t = setTimeout(() => setSecondsLeft((s) => Math.max(0, s - 1)), 1000);
    return () => clearTimeout(t);
  }, [secondsLeft, attemptOver]);

  const starsFilled = Math.max(0, Math.min(TOTAL_STARS, Math.ceil(chances / 2)));

  function spendChance() {
    const next = Math.max(0, chances - WRONG_COST);
    setChances(next);
    if (next <= 0) {
      setWrong(false);
      setOutOfChances(true);
      setAnswerRevealed(true);
      // Persist the reveal the instant it happens, not when Continue is
      // clicked — otherwise navigating away before clicking Continue loses
      // the reveal entirely and the task resets as if never attempted.
      markRevealed(slot.id, nextIdsOnComplete);
    }
    return next;
  }

  function handleSubmit() {
    if (!value.trim() || !question || attemptOver) return;
    const correct = normalizeAnswer(value) === normalizeAnswer(question.answer);
    if (correct) {
      setWrong(false);
      setCloseness(null);
      setRemark(SOLVE_REMARKS[Math.floor(Math.random() * SOLVE_REMARKS.length)]);
      setJustSolved(true);
      markSolved(slot.id, nextIdsOnComplete);
      return;
    }

    const next = spendChance();
    if (next <= 0) return;
    setWrong(true);
    setCloseness(checkCloseness(value, question));
  }

  function handleHint() {
    if (!question || attemptOver || hintsRemaining <= 0) return;
    if (revealedHints.length >= question.hints.length) return;
    setRevealedHints((prev) => [...prev, question.hints[prev.length]]);
    spendHint();
  }

  function handleRestart() {
    setValue("");
    setWrong(false);
    setCloseness(null);
    setRevealedHints([]);
    setAnswerRevealed(false);
    setSecondsLeft(TASK_SECONDS);
    setChances(TOTAL_CHANCES);
    setOutOfChances(false);
  }

  function handleContinue() {
    router.push(routeAfterSolve);
  }

  function handleRevealAnswer() {
    setAnswerRevealed(true);
    // Same reasoning as the auto-reveal path above: persist immediately,
    // not deferred to the Continue click.
    markRevealed(slot.id, nextIdsOnComplete);
  }

  return (
    <CrateReveal sceneId={sceneId}>
      <Card className="relative z-10 overflow-hidden border-white/10 bg-card/90 shadow-[0_8px_40px_rgba(0,0,0,0.5)] backdrop-blur-md">
        <CardHeader className="border-b border-white/5 pb-4">
          <CardTitle className="flex items-center justify-between gap-2 text-base">
            <span>{question?.title ?? "Loading task…"}</span>
            <Badge variant="secondary">
              Task {taskNumber} of {totalTasks} · {slot.difficulty}
            </Badge>
          </CardTitle>
          <Progress value={(taskNumber / totalTasks) * 100} className="mt-1" />
          {!attemptOver && (
            <div className="grid grid-cols-3 items-center pt-1">
              <span
                className={`justify-self-start font-mono text-sm ${secondsLeft <= 20 ? "text-red-400" : "text-muted-foreground"}`}
              >
                ⏱ {formatClock(secondsLeft)}
              </span>
              <span className="flex justify-self-center gap-1" aria-label={`${starsFilled} of ${TOTAL_STARS} chances remaining`}>
                {Array.from({ length: TOTAL_STARS }, (_, i) => (
                  <StarIcon
                    key={i}
                    filled={i < starsFilled}
                    className={`h-5 w-5 ${i < starsFilled ? "text-amber-400" : "text-white/20"}`}
                  />
                ))}
              </span>
              <Button
                variant="ghost"
                size="sm"
                onClick={handleRestart}
                className="h-6 justify-self-end px-2 text-xs text-muted-foreground"
              >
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
                    className="space-y-3"
                  >
                    <p className="rounded-lg bg-emerald-500/10 px-4 py-3 text-center font-medium text-emerald-400">{remark}</p>
                    <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 px-4 py-3">
                      <p className="text-xs uppercase tracking-wide text-amber-400/80">Answer</p>
                      <p className="text-lg font-semibold text-amber-300">{question.answer}</p>
                    </div>
                    <ExplanationBlock question={question} />
                    <Button onClick={handleContinue} className="w-full gap-1.5">
                      Continue <ArrowRightIcon />
                    </Button>
                  </motion.div>
                ) : alreadySolved ? (
                  <motion.div key="already" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-3">
                    <Badge className="bg-emerald-600">Solved</Badge>
                    <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 px-4 py-3">
                      <p className="text-xs uppercase tracking-wide text-amber-400/80">Answer</p>
                      <p className="text-lg font-semibold text-amber-300">{question.answer}</p>
                    </div>
                    <ExplanationBlock question={question} />
                    <Button onClick={handleContinue} className="gap-1.5">
                      Continue <ArrowRightIcon />
                    </Button>
                  </motion.div>
                ) : answerRevealed ? (
                  // Checked before `alreadyRevealed`: markRevealed() now fires the
                  // instant the reveal happens (not deferred to Continue), which
                  // flips the `alreadyRevealed` prop true on the very next render —
                  // this local state means "revealed just now, in this session," and
                  // must win so the actual answer still gets shown before Continue.
                  <motion.div key="reveal" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="space-y-3">
                    {outOfChances && <p className="text-sm font-medium text-red-400">❌ Out of chances — here&apos;s the answer:</p>}
                    <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 px-4 py-3">
                      <p className="text-xs uppercase tracking-wide text-amber-400/80">Answer</p>
                      <p className="text-lg font-semibold text-amber-300">{question.answer}</p>
                    </div>
                    <ExplanationBlock question={question} />
                    <Button onClick={handleContinue} className="w-full gap-1.5">
                      Continue <ArrowRightIcon />
                    </Button>
                  </motion.div>
                ) : alreadyRevealed ? (
                  <motion.div key="already-revealed" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-3">
                    <Badge variant="secondary">Answer revealed</Badge>
                    <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 px-4 py-3">
                      <p className="text-xs uppercase tracking-wide text-amber-400/80">Answer</p>
                      <p className="text-lg font-semibold text-amber-300">{question.answer}</p>
                    </div>
                    <ExplanationBlock question={question} />
                    <Button onClick={handleContinue} className="gap-1.5">
                      Continue <ArrowRightIcon />
                    </Button>
                  </motion.div>
                ) : timedOut ? (
                  <motion.div
                    key="timedout"
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ type: "spring", stiffness: 260, damping: 18 }}
                    className="space-y-3 rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-3 text-center"
                  >
                    <p className="font-medium text-red-400">⏰ Time&apos;s up!</p>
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
                        <span className="text-muted-foreground">({chances} chances left)</span>
                      </motion.p>
                    )}

                    {revealedHints.length > 0 && (
                      <ul className="space-y-1.5 rounded-md bg-muted/50 p-3 text-sm text-muted-foreground">
                        {revealedHints.map((hint, i) => (
                          <motion.li key={i} initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.05 }}>
                            💡 {hint}
                          </motion.li>
                        ))}
                      </ul>
                    )}

                    <div className="flex flex-wrap items-center gap-2">
                      {revealedHints.length < question.hints.length && (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={handleHint}
                          disabled={hintsRemaining <= 0}
                          title={
                            hintsRemaining <= 0
                              ? "No hints left for the rest of the game"
                              : `Uses 1 hint — ${hintsRemaining} of ${TOTAL_GAME_HINTS} left for the whole game`
                          }
                        >
                          💡 Hint ({revealedHints.length}/{question.hints.length} used) — {hintsRemaining}/{TOTAL_GAME_HINTS} left in game
                        </Button>
                      )}
                      <Button variant="outline" size="sm" onClick={handleRevealAnswer} className="border-amber-500/40 text-amber-400">
                        👁 Give up &amp; reveal
                      </Button>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </>
          )}
        </CardContent>
      </Card>
    </CrateReveal>
  );
}

function ExplanationBlock({ question }: { question: QuestionDefinition }) {
  return (
    <div className="rounded-lg border border-cyan-500/20 bg-cyan-500/5 px-4 py-3 text-left">
      <p className="text-xs uppercase tracking-wide text-cyan-300/80">How it&apos;s solved</p>
      <p className="mt-1 whitespace-pre-line text-sm leading-relaxed text-foreground/85">{getExplanation(question)}</p>
    </div>
  );
}
