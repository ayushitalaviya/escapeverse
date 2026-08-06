"use client";

import { use, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  SLOTS,
  SCENES,
  DIFFICULTY_ORDER,
  pickRandomQuestion,
  getSceneForLevel,
  getTierForScene,
  getNextScene,
  getExplanation,
  getSceneStatuses,
  type QuestionDefinition,
  type SlotDefinition,
} from "@/lib/game/campaign-levels";
import { checkCloseness, normalizeAnswer } from "@/lib/game/answer-closeness";
import { useCampaignStore, TOTAL_GAME_HINTS } from "@/store/useCampaignStore";
import { getSceneVisual } from "@/lib/game/scene-visuals";
import { GameplayBackground, GameplayFx } from "@/components/game/gameplay-scenery";
import { sora, plexMono } from "@/lib/fonts";
import { playCorrectSound, playIncorrectSound, setAudioMuted, useSceneAmbience } from "@/lib/audio/audio-manager";
import { useScrollThumb } from "@/lib/hooks/use-scroll-thumb";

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
const INTRO_MS = 2600;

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
  const muted = useCampaignStore((s) => s.muted);
  const setMuted = useCampaignStore((s) => s.setMuted);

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

  const sceneStatuses = getSceneStatuses(solvedLevelIds, unlockedLevelIds, revealedLevelIds);

  return (
    <TaskCard
      key={levelId}
      slot={slot}
      scene={scene}
      tierName={tier.name}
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
      sceneStatuses={sceneStatuses}
      solvedLevelIds={solvedLevelIds}
      revealedLevelIds={revealedLevelIds}
      muted={muted}
      setMuted={setMuted}
    />
  );
}

// Rendered with `key={levelId}` by the parent, so every new task gets a truly
// fresh mount — all local state (form value, hints, timer, chances, the
// session log...) starts clean via useState's initial values, with no
// manual "reset on change" effect needed at all.
function TaskCard({
  slot,
  scene,
  tierName,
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
  sceneStatuses,
  solvedLevelIds,
  revealedLevelIds,
  muted,
  setMuted,
}: {
  slot: SlotDefinition;
  scene: (typeof SCENES)[number];
  tierName: string;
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
  sceneStatuses: ReturnType<typeof getSceneStatuses>;
  solvedLevelIds: number[];
  revealedLevelIds: number[];
  muted: boolean;
  setMuted: (muted: boolean) => void;
}) {
  const router = useRouter();
  useSceneAmbience(scene.slug);
  const { scrollRef: artifactScrollRef, thumb, onThumbPointerDown, onThumbPointerMove, onThumbPointerUp } = useScrollThumb<HTMLDivElement>();

  useEffect(() => {
    setAudioMuted(muted);
  }, [muted]);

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
  const [shakeNonce, setShakeNonce] = useState(0);
  // A live, per-attempt log of what actually happened — not persisted (it's
  // just session flavor, matching the design's "Chamber Log"), reset every
  // task since this component remounts via key={levelId}.
  const [logLines, setLogLines] = useState<string[]>(["Chamber entered"]);
  function log(line: string) {
    setLogLines((prev) => [...prev, line]);
  }
  // A fresh question is drawn from the theme+difficulty pool once per mount
  // (i.e. once per task, since the parent keys this component by levelId) —
  // null until the client-side effect below fills it in, so server and
  // first-paint markup never have to guess a random pick.
  const [question, setQuestion] = useState<QuestionDefinition | null>(null);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- intentionally client-only: picking here during render would desync from the server-rendered markup and trigger a hydration mismatch.
    setQuestion(pickRandomQuestion(slot.sceneId, slot.difficulty));
  }, [slot]);

  // The cinematic "entering <world>" overlay (ported from the design's
  // playCard()) only plays for a scene's first task — that's the moment the
  // player is genuinely entering this world, not just moving between its
  // tasks.
  const isSceneEntry = taskNumber === 1;
  const [phase, setPhase] = useState<"intro" | "play">(isSceneEntry ? "intro" : "play");
  useEffect(() => {
    if (!isSceneEntry) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const t = setTimeout(() => setPhase("play"), reduced ? 0 : INTRO_MS);
    return () => clearTimeout(t);
  }, [isSceneEntry]);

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
      log("Out of chances — answer revealed");
      playIncorrectSound();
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
      log("Answer accepted — chamber sealed");
      playCorrectSound();
      markSolved(slot.id, nextIdsOnComplete);
      return;
    }

    const closenessResult = checkCloseness(value, question);
    const next = spendChance();
    if (next <= 0) return;
    setWrong(true);
    setCloseness(closenessResult);
    setShakeNonce((n) => n + 1);
    playIncorrectSound();
    log(closenessResult === "close" ? "Answer rejected — close" : "Answer rejected");
  }

  function handleHint() {
    if (!question || attemptOver || hintsRemaining <= 0) return;
    if (revealedHints.length >= question.hints.length) return;
    setRevealedHints((prev) => [...prev, question.hints[prev.length]]);
    spendHint();
    log(`Hint used — ${revealedHints.length + 1}/${question.hints.length}`);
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
    log("Chamber reset");
  }

  function handleContinue() {
    router.push(routeAfterSolve);
  }

  function handleRevealAnswer() {
    setAnswerRevealed(true);
    log("Answer revealed manually");
    // Same reasoning as the auto-reveal path above: persist immediately,
    // not deferred to the Continue click.
    markRevealed(slot.id, nextIdsOnComplete);
  }

  function enterScene(targetSceneId: number) {
    const status = sceneStatuses.find((s) => s.scene.id === targetSceneId);
    if (!status || status.status === "locked") return;
    router.push(`/levels/${status.scene.levelIds[0]}`);
  }

  const sceneIndex = SCENES.findIndex((s) => s.id === scene.id);
  const visual = getSceneVisual(scene.slug);
  const diffIndex = DIFFICULTY_ORDER.indexOf(slot.difficulty);
  const sceneSlots = SLOTS.filter((s) => scene.levelIds.includes(s.id));
  const progressPct = Math.round((taskNumber / totalTasks) * 100);
  const lastHint = revealedHints[revealedHints.length - 1];

  const showAttemptResult = justSolved || alreadySolved || answerRevealed || alreadyRevealed || timedOut;

  return (
    <div
      className={`${sora.variable} ${plexMono.variable} gp-root`}
      style={{
        position: "fixed", inset: 0, overflow: "hidden", background: "#07070A", color: "#ECEBF0",
        fontFamily: "var(--font-sora), system-ui, sans-serif",
        ["--acc" as string]: visual.acc,
      }}
    >
      <GameplayBackground envIndex={sceneIndex} />
      <GameplayFx mode={visual.mode} accent={visual.acc} />

      {/* Foreground UI — a single wrapper so the mobile breakpoint can turn
          this whole absolutely-positioned layout into a scrollable stacked
          column without touching the fixed, viewport-filling background
          layers above or the fullscreen intro overlay below. */}
      <div className="gp-foreground" style={{ position: "absolute", inset: 0 }}>

      {/* Top bar */}
      <div className="gp-topbar" style={{ position: "absolute", top: 0, left: 0, right: 0, height: 60, zIndex: 12, display: "flex", alignItems: "center", justifyContent: "space-between", padding: "0 22px", background: "linear-gradient(180deg, rgba(6,6,10,.72), rgba(6,6,10,0))", backdropFilter: "blur(6px)", gap: 12 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12, minWidth: 0 }}>
          <div style={{ width: 9, height: 9, transform: "rotate(45deg)", background: "var(--acc)", boxShadow: "0 0 14px var(--acc)", flexShrink: 0 }} />
          <span style={{ fontFamily: "var(--font-plex-mono), monospace", fontSize: 10, letterSpacing: ".3em", textTransform: "uppercase", color: "rgba(236,235,240,.6)" }}>EscapeVerse</span>
          <span style={{ width: 1, height: 16, background: "rgba(255,255,255,.12)", margin: "0 4px" }} />
          <span style={{ fontSize: 13, fontWeight: 600, letterSpacing: "-0.01em", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{scene.name}</span>
        </div>
        <div className="gp-chips" style={{ display: "flex", gap: 7, overflow: "visible" }}>
          {sceneStatuses.map(({ scene: s, status }, i) => {
            const on = s.id === scene.id;
            const locked = status === "locked";
            return (
              <div key={s.id} className="gp-chip-wrap" style={{ position: "relative", flexShrink: 0 }}>
                <span className="gp-chip-tip">{s.name}{locked ? " — Locked" : ""}</span>
                <button
                  onClick={() => enterScene(s.id)}
                  disabled={locked}
                  aria-label={locked ? `${s.name} — locked` : s.name}
                  style={{
                    display: "inline-flex", alignItems: "center", gap: 5,
                    cursor: locked ? "not-allowed" : "pointer", height: 30, padding: "0 13px", borderRadius: 999,
                    border: `1px solid ${on ? "var(--acc)" : locked ? "rgba(255,255,255,.08)" : "rgba(255,255,255,.14)"}`,
                    borderStyle: locked ? "dashed" : "solid",
                    background: on ? "color-mix(in oklab, var(--acc) 24%, transparent)" : "rgba(255,255,255,.05)",
                    color: on ? "#fff" : locked ? "rgba(236,235,240,.35)" : "rgba(236,235,240,.75)",
                    opacity: locked ? 0.6 : 1,
                    fontFamily: "var(--font-plex-mono), monospace", fontSize: 9.5, letterSpacing: ".2em",
                  }}
                >
                  {locked && <span aria-hidden style={{ fontSize: 10 }}>🔒</span>}
                  {String(i + 1).padStart(2, "0")}
                </button>
              </div>
            );
          })}
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 8, flexShrink: 0 }}>
          <button
            onClick={() => setMuted(!muted)}
            aria-label={muted ? "Unmute sound" : "Mute sound"}
            title={muted ? "Unmute sound" : "Mute sound"}
            style={{
              cursor: "pointer", width: 32, height: 32, borderRadius: 999, border: "1px solid rgba(255,255,255,.14)",
              background: "rgba(255,255,255,.05)", color: "rgba(236,235,240,.7)", display: "flex", alignItems: "center",
              justifyContent: "center", fontSize: 14,
            }}
          >
            <span aria-hidden>{muted ? "🔇" : "🔊"}</span>
          </button>
          <Link
            href="/levels"
            style={{ cursor: "pointer", height: 32, padding: "0 16px", borderRadius: 999, border: "1px solid rgba(255,255,255,.14)", background: "rgba(255,255,255,.05)", color: "rgba(236,235,240,.7)", fontFamily: "var(--font-plex-mono), monospace", fontSize: 9.5, letterSpacing: ".22em", textTransform: "uppercase", display: "flex", alignItems: "center", whiteSpace: "nowrap", flexShrink: 0 }}
          >
            Leave room
          </Link>
        </div>
      </div>

      {/* Left sidebar — world info + adventure journal */}
      <div className="gp-sidebar gp-sidebar-left" style={{ position: "absolute", left: 22, top: 78, width: 286, zIndex: 12, display: "flex", flexDirection: "column", gap: 12 }}>
        <div style={{ padding: "18px 20px", borderRadius: 18, background: "rgba(10,10,16,.42)", border: "1px solid rgba(255,255,255,.09)", backdropFilter: "blur(16px)", boxShadow: "0 24px 70px rgba(0,0,0,.5)" }}>
          <div style={{ fontFamily: "var(--font-plex-mono), monospace", fontSize: 9.5, letterSpacing: ".28em", textTransform: "uppercase", color: "var(--acc)" }}>
            {tierName} · {visual.kick}
          </div>
          <div style={{ marginTop: 8, fontSize: 21, fontWeight: 700, letterSpacing: "-0.02em" }}>{scene.name}</div>
          <div style={{ marginTop: 8, fontSize: 12.5, fontWeight: 200, lineHeight: 1.5, color: "rgba(236,235,240,.6)" }}>{scene.narrative}</div>
          <div style={{ marginTop: 12, display: "flex", alignItems: "center", gap: 10 }}>
            <span style={{ fontFamily: "var(--font-plex-mono), monospace", fontSize: 9.5, letterSpacing: ".2em", textTransform: "uppercase", color: "rgba(236,235,240,.4)" }}>{slot.difficulty}</span>
            <div style={{ display: "flex", gap: 4 }}>
              {Array.from({ length: 5 }, (_, i) => (
                <div key={i} style={{ width: 12, height: 4, borderRadius: 2, background: i <= diffIndex ? "var(--acc)" : "rgba(255,255,255,.12)" }} />
              ))}
            </div>
          </div>
          <div style={{ marginTop: 16, height: 3, borderRadius: 2, background: "rgba(255,255,255,.1)", overflow: "hidden" }}>
            <div style={{ height: 3, width: `${progressPct}%`, borderRadius: 2, background: "var(--acc)", boxShadow: "0 0 12px var(--acc)", transition: "width .8s cubic-bezier(.2,.8,.2,1)" }} />
          </div>
        </div>

        <div style={{ padding: "16px 18px", borderRadius: 18, background: "rgba(10,10,16,.42)", border: "1px solid rgba(255,255,255,.09)", backdropFilter: "blur(16px)", boxShadow: "0 24px 70px rgba(0,0,0,.5)" }}>
          <div style={{ fontFamily: "var(--font-plex-mono), monospace", fontSize: 9.5, letterSpacing: ".28em", textTransform: "uppercase", color: "rgba(236,235,240,.4)" }}>Adventure journal</div>
          <div style={{ marginTop: 14, display: "flex", flexDirection: "column", gap: 2 }}>
            {sceneSlots.map((s) => {
              const cur = s.id === slot.id;
              const done = solvedLevelIds.includes(s.id);
              const revealed = !done && revealedLevelIds.includes(s.id);
              return (
                <div key={s.id} style={{ display: "flex", alignItems: "center", gap: 11, padding: "9px 8px", borderRadius: 10, background: cur ? "color-mix(in oklab, var(--acc) 12%, transparent)" : "transparent" }}>
                  <span
                    style={{
                      width: 8, height: 8, flex: "0 0 8px", transform: "rotate(45deg)",
                      border: `1px solid ${cur ? "var(--acc)" : "rgba(255,255,255,.28)"}`,
                      background: done ? "var(--acc)" : "transparent",
                      boxShadow: done ? "0 0 12px var(--acc)" : "none",
                      borderRadius: done ? 2 : 0,
                    }}
                  />
                  <span style={{ fontSize: 12.5, fontWeight: cur ? 600 : 400, letterSpacing: "-0.01em", color: done ? "rgba(236,235,240,.55)" : cur ? "#ECEBF0" : "rgba(236,235,240,.28)" }}>
                    {done ? `${s.difficulty} task · solved` : revealed ? `${s.difficulty} task · revealed` : cur ? `${s.difficulty} task` : `Sealed`}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Right sidebar — timer, chances/hints, log */}
      <div className="gp-sidebar gp-sidebar-right" style={{ position: "absolute", right: 22, top: 78, width: 212, zIndex: 12, display: "flex", flexDirection: "column", gap: 12 }}>
        <div style={{ padding: "18px 20px", borderRadius: 18, background: "rgba(10,10,16,.42)", border: "1px solid rgba(255,255,255,.09)", backdropFilter: "blur(16px)", boxShadow: "0 24px 70px rgba(0,0,0,.5)" }}>
          <div style={{ fontFamily: "var(--font-plex-mono), monospace", fontSize: 9.5, letterSpacing: ".28em", textTransform: "uppercase", color: "rgba(236,235,240,.4)" }}>Time in room</div>
          <div style={{ marginTop: 8, fontFamily: "var(--font-plex-mono), monospace", fontSize: 27, letterSpacing: ".04em", color: secondsLeft <= 20 && !attemptOver ? "#f0b6b6" : "#ECEBF0" }}>
            {formatClock(secondsLeft)}
          </div>
          <div style={{ marginTop: 18, display: "flex", justifyContent: "space-between", alignItems: "flex-end" }}>
            <div>
              <div style={{ fontFamily: "var(--font-plex-mono), monospace", fontSize: 9.5, letterSpacing: ".24em", textTransform: "uppercase", color: "rgba(236,235,240,.4)" }}>Chances</div>
              <div style={{ marginTop: 5, fontSize: 19, fontWeight: 700, color: "var(--acc)" }}>{starsFilled}/{TOTAL_STARS}</div>
            </div>
            <div style={{ textAlign: "right" }}>
              <div style={{ fontFamily: "var(--font-plex-mono), monospace", fontSize: 9.5, letterSpacing: ".24em", textTransform: "uppercase", color: "rgba(236,235,240,.4)" }}>Hints</div>
              <div style={{ marginTop: 5, fontSize: 19, fontWeight: 700 }}>{hintsRemaining}/{TOTAL_GAME_HINTS}</div>
            </div>
          </div>
          {!attemptOver && (
            <button
              onClick={handleRestart}
              style={{
                marginTop: 14, width: "100%", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", gap: 7,
                padding: "10px 14px", borderRadius: 12, border: "1px solid rgba(255,255,255,.16)", background: "rgba(255,255,255,.05)",
                color: "rgba(236,235,240,.86)", fontFamily: "var(--font-sora), sans-serif", fontSize: 11.5, fontWeight: 500,
                letterSpacing: ".04em", textTransform: "uppercase",
              }}
            >
              <span aria-hidden style={{ fontSize: 13 }}>↻</span>
              Restart
            </button>
          )}
        </div>

        <div style={{ padding: "18px 20px", borderRadius: 18, background: "rgba(10,10,16,.42)", border: "1px solid rgba(255,255,255,.09)", backdropFilter: "blur(16px)", boxShadow: "0 24px 70px rgba(0,0,0,.5)" }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
            <div style={{ fontFamily: "var(--font-plex-mono), monospace", fontSize: 9.5, letterSpacing: ".28em", textTransform: "uppercase", color: "rgba(236,235,240,.4)" }}>Hints</div>
            <div style={{ display: "flex", gap: 5 }}>
              {Array.from({ length: question?.hints.length ?? 0 }, (_, i) => (
                <span key={i} style={{ width: 7, height: 7, borderRadius: "50%", background: i < revealedHints.length ? "var(--acc)" : "rgba(255,255,255,.14)", boxShadow: i < revealedHints.length ? "0 0 10px var(--acc)" : "none" }} />
              ))}
            </div>
          </div>
          <button
            onClick={handleHint}
            disabled={attemptOver || hintsRemaining <= 0 || !question || revealedHints.length >= question.hints.length}
            title={hintsRemaining <= 0 ? "No hints left for the rest of the game" : undefined}
            style={{ marginTop: 14, width: "100%", cursor: "pointer", padding: "12px 14px", borderRadius: 12, border: "1px solid rgba(255,255,255,.16)", background: "rgba(255,255,255,.05)", color: "rgba(236,235,240,.86)", fontFamily: "var(--font-sora), sans-serif", fontSize: 12.5, fontWeight: 500, opacity: attemptOver || hintsRemaining <= 0 || (question && revealedHints.length >= question.hints.length) ? 0.5 : 1 }}
          >
            Ask the room
          </button>
          <div style={{ marginTop: 12, fontSize: 11.5, fontWeight: 200, lineHeight: 1.5, color: "rgba(236,235,240,.55)", minHeight: 16 }}>{lastHint ?? ""}</div>
          {!attemptOver && (
            <button
              onClick={handleRevealAnswer}
              style={{
                marginTop: 10, width: "100%", cursor: "pointer", padding: "10px 14px", borderRadius: 12,
                border: "1px solid rgba(232,110,110,.35)", background: "rgba(232,110,110,.08)", color: "rgba(240,182,182,.9)",
                fontFamily: "var(--font-sora), sans-serif", fontSize: 11.5, fontWeight: 500, letterSpacing: ".04em", textTransform: "uppercase",
              }}
            >
              Give up &amp; reveal
            </button>
          )}
        </div>

        <div style={{ padding: "18px 20px", borderRadius: 18, background: "rgba(10,10,16,.42)", border: "1px solid rgba(255,255,255,.09)", backdropFilter: "blur(16px)", boxShadow: "0 24px 70px rgba(0,0,0,.5)" }}>
          <div style={{ fontFamily: "var(--font-plex-mono), monospace", fontSize: 9.5, letterSpacing: ".28em", textTransform: "uppercase", color: "rgba(236,235,240,.4)" }}>Chamber Log</div>
          <div style={{ marginTop: 12, display: "flex", flexDirection: "column", gap: 8, fontFamily: "var(--font-plex-mono), monospace", fontSize: 10.5, color: "rgba(236,235,240,.55)" }}>
            {logLines.slice(-3).map((line, i) => (
              <div key={i} style={{ display: "flex", gap: 8 }}>
                <span style={{ color: "var(--acc)" }}>›</span>
                <span>{line}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Center artifact card — the puzzle */}
      <div
        className="gp-artifact"
        style={{
          position: "absolute", left: "50%", top: "50%", width: "min(46vw,620px,calc(100vw - 600px))", minWidth: 330,
          maxHeight: "calc(100vh - 100px)", transform: "translate(-50%,-50%)", zIndex: 10,
          display: "flex", flexDirection: "column",
        }}
      >
        <div
          ref={artifactScrollRef}
          style={{ position: "relative", padding: "44px 46px 40px", borderRadius: visual.art.rad, background: visual.art.bg, border: `1px solid ${visual.art.bd}`, boxShadow: "0 50px 120px rgba(0,0,0,.6), 0 0 70px rgba(200,180,140,.16), 0 0 0 1px rgba(255,255,255,.14) inset", color: visual.art.fg, overflowY: "auto", minHeight: 0, flex: "1 1 auto" }}
        >
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 20, marginBottom: 22, flexWrap: "wrap" }}>
            <div style={{ fontFamily: "var(--font-plex-mono), monospace", fontSize: 10, letterSpacing: ".3em", textTransform: "uppercase", opacity: 0.62 }}>{visual.art.kind}</div>
            <div style={{ fontFamily: "var(--font-plex-mono), monospace", fontSize: 10, letterSpacing: ".26em", opacity: 0.5 }}>TASK {String(taskNumber).padStart(2, "0")} / {String(totalTasks).padStart(2, "0")}</div>
          </div>

          {!question ? (
            <div style={{ fontSize: "clamp(19px,2.1vw,29px)", minHeight: "2.9em", opacity: 0.4 }}>…</div>
          ) : (
            <>
              <div style={{ fontFamily: "var(--font-plex-mono), monospace", fontSize: 11, letterSpacing: ".14em", textTransform: "uppercase", opacity: 0.55 }}>{question.title}</div>
              <div style={{ marginTop: 8, fontSize: "clamp(19px,2.1vw,29px)", fontWeight: 400, lineHeight: 1.42, letterSpacing: "-0.01em", whiteSpace: "pre-line", minHeight: "2.9em" }}>{question.prompt}</div>

              {showAttemptResult ? (
                <div style={{ marginTop: 30 }}>
                  {justSolved && <p style={gpMessageStyle(visual, "good")}>{remark}</p>}
                  {outOfChances && <p style={gpMessageStyle(visual, "bad")}>Out of chances — here&apos;s the answer:</p>}
                  {timedOut ? (
                    <>
                      <p style={gpMessageStyle(visual, "bad")}>Time&apos;s up! Give it another shot.</p>
                      <GpButton onClick={handleRestart} style={{ marginTop: 12 }}>Try Again</GpButton>
                    </>
                  ) : (
                    <>
                      <div style={{ border: `1px solid ${visual.art.bd}`, borderRadius: 4, background: "rgba(0,0,0,.08)", padding: "14px 18px", marginTop: 6 }}>
                        <div style={{ fontFamily: "var(--font-plex-mono), monospace", fontSize: 10, letterSpacing: ".2em", textTransform: "uppercase", opacity: 0.6 }}>Answer</div>
                        <div style={{ marginTop: 4, fontSize: 18 }}>{question.answer}</div>
                      </div>
                      <div style={{ marginTop: 12, border: `1px solid ${visual.art.bd}`, borderRadius: 4, background: "rgba(0,0,0,.05)", padding: "12px 16px" }}>
                        <div style={{ fontFamily: "var(--font-plex-mono), monospace", fontSize: 10, letterSpacing: ".2em", textTransform: "uppercase", opacity: 0.6 }}>How it&apos;s solved</div>
                        <p style={{ margin: "6px 0 0", fontSize: 13, lineHeight: 1.55, whiteSpace: "pre-line", opacity: 0.85 }}>{getExplanation(question)}</p>
                      </div>
                      {alreadySolved && <div style={{ marginTop: 10, fontFamily: "var(--font-plex-mono), monospace", fontSize: 11, letterSpacing: ".16em", opacity: 0.6 }}>ALREADY SEALED</div>}
                      {alreadyRevealed && !alreadySolved && <div style={{ marginTop: 10, fontFamily: "var(--font-plex-mono), monospace", fontSize: 11, letterSpacing: ".16em", color: "#8a3d3d" }}>ANSWER WAS REVEALED</div>}
                      <GpButton onClick={handleContinue} style={{ marginTop: 16, width: "100%" }}>Continue ▶</GpButton>
                    </>
                  )}
                </div>
              ) : (
                <>
                  <div key={shakeNonce} className={wrong ? "gp-shake" : undefined} style={{ marginTop: 30, display: "flex", gap: 12, alignItems: "stretch", flexWrap: "wrap" }}>
                    <input
                      value={value}
                      onChange={(e) => setValue(e.target.value)}
                      onKeyDown={(e) => e.key === "Enter" && handleSubmit()}
                      placeholder="speak your answer"
                      style={{
                        flex: "1 1 180px", minWidth: 0, padding: "16px 18px", borderRadius: 4,
                        border: `1px solid ${visual.art.bd}`, background: visual.art.field, color: "inherit",
                        fontSize: 15, letterSpacing: ".02em", outline: "none",
                      }}
                    />
                    <GpButton onClick={handleSubmit} disabled={!value.trim()}>Try the answer</GpButton>
                  </div>

                  {wrong && (
                    <p style={gpMessageStyle(visual, closeness === "close" ? "good" : "bad")}>
                      {closeness === "close" ? "So close! You're on the right track." : "Nothing moves. The room disagrees."}{" "}
                      <span style={{ opacity: 0.6 }}>({chances} chances left)</span>
                    </p>
                  )}
                </>
              )}
            </>
          )}
        </div>
        {thumb.visible && (
          <div
            className="cs-thumb"
            onPointerDown={onThumbPointerDown}
            onPointerMove={onThumbPointerMove}
            onPointerUp={onThumbPointerUp}
            style={{ top: thumb.top, height: thumb.height }}
          />
        )}
      </div>

      {/* Bottom bar */}
      <div className="gp-bottombar" style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: 64, zIndex: 12, display: "flex", alignItems: "center", justifyContent: "space-between", padding: "0 26px", background: "linear-gradient(0deg, rgba(6,6,10,.7), rgba(6,6,10,0))", gap: 12 }}>
        <div style={{ fontSize: 12.5, fontWeight: 200, letterSpacing: ".01em", color: "rgba(236,235,240,.55)", fontStyle: "italic", minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{scene.narrative}</div>
        <div style={{ display: "flex", alignItems: "center", gap: 10, fontFamily: "var(--font-plex-mono), monospace", fontSize: 9.5, letterSpacing: ".24em", textTransform: "uppercase", color: "rgba(236,235,240,.35)", flexShrink: 0 }}>
          <span style={{ display: "flex", alignItems: "flex-end", gap: 2 }}>
            <span style={{ width: 2, height: 7, background: "var(--acc)", animation: "gp-tick 1.1s ease-in-out infinite" }} />
            <span style={{ width: 2, height: 12, background: "var(--acc)", animation: "gp-tick 1.4s ease-in-out infinite" }} />
            <span style={{ width: 2, height: 5, background: "var(--acc)", animation: "gp-tick .9s ease-in-out infinite" }} />
            <span style={{ width: 2, height: 10, background: "var(--acc)", animation: "gp-tick 1.7s ease-in-out infinite" }} />
          </span>
          <span>{visual.amb}</span>
        </div>
      </div>

      </div>

      {/* World-intro cinematic overlay */}
      <div
        style={{
          position: "absolute", inset: 0, zIndex: 16, pointerEvents: "none", display: "flex", flexDirection: "column",
          alignItems: "center", justifyContent: "center", gap: 16, background: "rgba(5,5,9,.55)",
          opacity: phase === "intro" ? 1 : 0, transition: "opacity .5s ease",
        }}
      >
        <div style={{ fontFamily: "var(--font-plex-mono), monospace", fontSize: 10.5, letterSpacing: ".4em", textTransform: "uppercase", color: "var(--acc)" }}>{visual.kick}</div>
        <div style={{ fontSize: "clamp(34px,5.4vw,78px)", fontWeight: 800, letterSpacing: "-0.045em", lineHeight: 0.98, textAlign: "center" }}>{scene.name}</div>
        <div style={{ fontFamily: "var(--font-plex-mono), monospace", fontSize: 10.5, letterSpacing: ".26em", textTransform: "uppercase", color: "rgba(236,235,240,.45)" }}>{tierName}</div>
      </div>
    </div>
  );
}

function gpMessageStyle(visual: ReturnType<typeof getSceneVisual>, tone: "good" | "bad"): React.CSSProperties {
  return {
    margin: "10px 0 0", padding: "12px 16px", borderRadius: 4,
    border: `1px solid ${tone === "bad" ? "rgba(200,80,80,.5)" : visual.acc}`,
    background: "rgba(0,0,0,.06)",
    color: tone === "bad" ? "#8a3d3d" : "inherit",
    fontSize: 13, letterSpacing: ".02em",
  };
}

function GpButton({
  onClick,
  disabled,
  children,
  style,
}: {
  onClick: () => void;
  disabled?: boolean;
  children: React.ReactNode;
  style?: React.CSSProperties;
}) {
  return (
    <button
      onClick={disabled ? undefined : onClick}
      disabled={disabled}
      style={{
        position: "relative", overflow: "hidden", cursor: disabled ? "not-allowed" : "pointer", border: 0,
        padding: "16px 32px", borderRadius: 4, fontFamily: "var(--font-sora), sans-serif", fontSize: 14, fontWeight: 700,
        letterSpacing: ".02em", color: "#0B0A0F", background: "linear-gradient(100deg,#FFFFFF, var(--acc))",
        boxShadow: "0 14px 44px color-mix(in oklab, var(--acc) 45%, transparent)", opacity: disabled ? 0.5 : 1,
        ...style,
      }}
    >
      {children}
    </button>
  );
}
