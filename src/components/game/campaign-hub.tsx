"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { sora, plexMono } from "@/lib/fonts";
import { getSceneStatuses, type SceneStatus } from "@/lib/game/campaign-levels";
import { useCampaignStore } from "@/store/useCampaignStore";
import { EscapeVerseEnding } from "@/components/game/escape-verse-ending";

// Ported from the same Claude Design Tool (.dc.html) pipeline as
// escape-verse-landing.tsx — see that file's header comment for the general
// approach (useState for the handful of values driving conditional render,
// a single rAF loop mutating refs directly for everything else).
//
// This one is a genuinely different interaction model from the source
// design though: the original's "Play Current Room" button fakes solving
// all 5 tasks of a room locally (particle burst, pips lighting up, then an
// orb "leap" to the next platform) with no real puzzle underneath. Here,
// solving is real and happens on /levels/[id]; clicking any unlocked
// platform (or the button) just navigates there. The leap animation instead
// plays automatically when this hub notices — via lastHubSceneIndex in the
// campaign store — that the real current scene advanced since the last
// visit (i.e. the player just finished a scene elsewhere and came back).

const STEP = 470;

// Fixed level-design placement, matching the source design 1:1 — this is
// spatial layout data, not derived from anything.
const PLATFORM_POS: Array<{ x: number; y: number; z: number }> = [
  { x: -160, y: 0, z: 60 },
  { x: 150, y: -470, z: -30 },
  { x: -195, y: -940, z: -130 },
  { x: 175, y: -1410, z: -40 },
  { x: -145, y: -1880, z: 50 },
  { x: 205, y: -2350, z: -90 },
  { x: -120, y: -2820, z: -20 },
];

// The portal above the 7th platform (rendered separately, see `portalRef`
// below) — its own fixed position, one leap-step further out than the
// strict per-platform STEP spacing (matching the design's own hand-placed
// `translate3d(0,-3500px,-140px)`), reached once every task is done.
const PORTAL_POS = { x: 0, y: -3500, z: -140 };

// Short, physical-action objective lines in the same voice as the design's
// originals (which are demo flavor text, not literal game mechanics — same
// genre as each real scene's `narrative` field in campaign-levels.ts, just
// paraphrased into an imperative one-liner). Indices 0-2 already matched
// the real scenes in the source design; 3-6 are rewritten to match the real
// Jungle Adventure / Cyber City / Detective Mystery / Time Travel scenes.
const OBJECTIVES = [
  "Relight all five candles before the chandelier falls.",
  "Read the tide table. The knots spell the captain's name.",
  "Restore gravity in the correct sequence of five modules.",
  "Cross the bridge and outsmart the temple to claim the golden idol.",
  "Take back every system before the grid goes fully dark.",
  "Follow the clues and unmask the culprit before they slip away.",
  "Repair every fracture before history unravels completely.",
];

function SlabDoors() {
  return (
    <div style={{ position: "absolute", left: 0, right: 0, bottom: 20, display: "flex", justifyContent: "center", gap: 13 }}>
      {Array.from({ length: 5 }, (_, k) => (
        <span key={k} data-door style={{ width: 25, height: 33, borderRadius: "13px 13px 3px 3px", background: "rgba(190,205,240,.1)" }} />
      ))}
    </div>
  );
}

function SlabRings() {
  return (
    <>
      <div style={{ position: "absolute", left: "50%", top: "50%", width: 262, height: 262, transform: "translate(-50%,-50%)", borderRadius: "50%", border: "1px dashed oklch(0.85 0.13 195 / 0.22)", animation: "hb-spin 52s linear infinite" }} />
      <div style={{ position: "absolute", left: "50%", top: "50%", width: 150, height: 150, transform: "translate(-50%,-50%)", border: "1px solid oklch(0.8 0.14 250 / 0.16)", animation: "hb-spinRev 74s linear infinite" }} />
      <div style={{ position: "absolute", left: "50%", top: "50%", width: 64, height: 64, transform: "translate(-50%,-50%) rotate(45deg)", border: "1px solid oklch(0.85 0.12 195 / 0.28)" }} />
    </>
  );
}

// Platform 0 — Haunted Mansion: dark house silhouette, two lit windows,
// occasional lightning flash, drifting dust motes.
function Mini0() {
  return (
    <div data-mini style={{ position: "absolute", left: -150, top: -292, width: 300, height: 210, transform: "translateZ(-78px)" }}>
      <div style={{ position: "absolute", left: "24%", bottom: 0, width: "52%", height: "74%", clipPath: "polygon(50% 0,100% 34%,100% 100%,0 100%,0 34%)", background: "linear-gradient(180deg,#171420,#0B0A11)", borderBottom: "1px solid oklch(0.7 0.14 320 / 0.35)" }} />
      <div data-lit style={{ position: "absolute", left: "36%", bottom: "24%", width: "10%", height: "14%", background: "oklch(0.85 0.14 75 / 0.75)", boxShadow: "0 0 16px oklch(0.82 0.15 75)" }} />
      <div data-lit style={{ position: "absolute", left: "56%", bottom: "24%", width: "10%", height: "14%", background: "oklch(0.85 0.14 75 / 0.5)", boxShadow: "0 0 14px oklch(0.82 0.15 75)" }} />
      <div style={{ position: "absolute", inset: 0, background: "radial-gradient(50% 40% at 50% 20%, rgba(220,230,255,.5), rgba(0,0,0,0) 60%)", animation: "hb-bolt 7s linear infinite" }} />
      <div style={{ position: "absolute", left: "12%", bottom: "14%", width: 22, height: 22, borderRadius: "50%", background: "radial-gradient(circle,rgba(230,240,255,.55),rgba(230,240,255,0) 70%)", animation: "hb-drift 9s ease-in-out infinite" }} />
      <div style={{ position: "absolute", right: "14%", bottom: "32%", width: 16, height: 16, borderRadius: "50%", background: "radial-gradient(circle,rgba(230,240,255,.4),rgba(230,240,255,0) 70%)", animation: "hb-drift 13s ease-in-out infinite reverse" }} />
    </div>
  );
}

// Platform 1 — Pirate Ship: waves, a swaying hull, two sails, one lantern.
function Mini1() {
  return (
    <div data-mini style={{ position: "absolute", left: -150, top: -292, width: 300, height: 210, transform: "translateZ(-78px)" }}>
      <div style={{ position: "absolute", left: "8%", right: "8%", bottom: 0, height: "34%", background: "linear-gradient(180deg, oklch(0.42 0.11 225 / 0.55), oklch(0.28 0.09 235 / 0.3))", animation: "hb-wave 7s ease-in-out infinite" }} />
      <div style={{ position: "absolute", left: "26%", bottom: "24%", width: "48%", height: "18%", clipPath: "polygon(6% 0,94% 0,80% 100%,20% 100%)", background: "linear-gradient(180deg,#1B1712,#0C0A08)", animation: "hb-sway 6s ease-in-out infinite", transformOrigin: "50% 100%" }} />
      <div style={{ position: "absolute", left: "46%", bottom: "40%", width: 2, height: "44%", background: "rgba(220,225,240,.5)" }} />
      <div style={{ position: "absolute", left: "30%", bottom: "44%", width: "17%", height: "32%", clipPath: "polygon(100% 0,100% 100%,0 88%)", background: "rgba(235,238,248,.28)", animation: "hb-sway 5s ease-in-out infinite" }} />
      <div style={{ position: "absolute", left: "50%", bottom: "50%", width: "15%", height: "26%", clipPath: "polygon(0 0,0 100%,100% 84%)", background: "rgba(235,238,248,.2)", animation: "hb-sway 6.5s ease-in-out infinite reverse" }} />
      <div data-lit style={{ position: "absolute", left: "60%", bottom: "28%", width: 8, height: 8, borderRadius: "50%", background: "oklch(0.88 0.14 85)", boxShadow: "0 0 16px oklch(0.85 0.15 85)" }} />
    </div>
  );
}

// Platform 2 — Space Station: planet, orbit ring, drifting module, satellite.
function Mini2() {
  return (
    <div data-mini style={{ position: "absolute", left: -150, top: -292, width: 300, height: 210, transform: "translateZ(-78px)" }}>
      <div style={{ position: "absolute", right: "12%", top: "8%", width: 86, height: 86, borderRadius: "50%", background: "radial-gradient(circle at 34% 30%, oklch(0.62 0.14 260), oklch(0.28 0.1 265) 70%)", boxShadow: "0 0 40px oklch(0.5 0.16 265 / 0.5)" }} />
      <div style={{ position: "absolute", right: "6%", top: "22%", width: 130, height: 26, borderRadius: "50%", border: "1px solid rgba(200,215,255,.3)", transform: "rotate(-18deg)" }} />
      <div style={{ position: "absolute", left: "16%", bottom: "16%", width: 80, height: 26, borderRadius: 6, background: "linear-gradient(90deg,#14141C,#22222E)", border: "1px solid rgba(190,210,255,.25)", animation: "hb-drift 11s ease-in-out infinite" }} />
      <div data-lit style={{ position: "absolute", left: "22%", bottom: "22%", width: 6, height: 6, borderRadius: "50%", background: "oklch(0.9 0.15 195)", boxShadow: "0 0 14px oklch(0.85 0.16 195)" }} />
      <div style={{ position: "absolute", left: "44%", top: "24%", width: 12, height: 12, transform: "rotate(45deg)", border: "1px solid rgba(200,220,255,.35)", animation: "hb-drift 8s ease-in-out infinite" }} />
    </div>
  );
}

// Platform 3 — Jungle Adventure: temple roof + banners (matches the real
// narrative's "outsmart the temple" beat), one torch-lit dot.
function Mini3() {
  return (
    <div data-mini style={{ position: "absolute", left: -150, top: -292, width: 300, height: 210, transform: "translateZ(-78px)" }}>
      <div style={{ position: "absolute", left: "22%", bottom: 0, width: "56%", height: "16%", background: "linear-gradient(180deg,#242017,#12100C)" }} />
      <div style={{ position: "absolute", left: "26%", bottom: "16%", width: "8%", height: "44%", background: "linear-gradient(180deg,#2B2619,#171409)" }} />
      <div style={{ position: "absolute", left: "46%", bottom: "16%", width: "8%", height: "44%", background: "linear-gradient(180deg,#2B2619,#171409)" }} />
      <div style={{ position: "absolute", left: "66%", bottom: "16%", width: "8%", height: "44%", background: "linear-gradient(180deg,#2B2619,#171409)" }} />
      <div style={{ position: "absolute", left: "22%", bottom: "60%", width: "56%", height: "16%", clipPath: "polygon(50% 0,100% 100%,0 100%)", background: "linear-gradient(180deg,#302A1B,#1A160E)" }} />
      <div data-lit style={{ position: "absolute", left: "34%", bottom: "36%", width: 10, height: 16, borderRadius: "50% 50% 40% 40%", background: "radial-gradient(circle at 50% 70%,#fff,oklch(0.84 0.15 75) 55%,rgba(255,180,80,0) 78%)", animation: "hb-flame 1.5s ease-in-out infinite" }} />
      <div data-lit style={{ position: "absolute", right: "32%", bottom: "36%", width: 9, height: 14, borderRadius: "50% 50% 40% 40%", background: "radial-gradient(circle at 50% 70%,#fff,oklch(0.84 0.15 75) 55%,rgba(255,180,80,0) 78%)", animation: "hb-flame 1.9s ease-in-out infinite" }} />
      <div style={{ position: "absolute", left: "50%", top: "6%", width: 34, height: 34, transform: "translateX(-50%) rotate(45deg)", border: "1px solid oklch(0.85 0.12 85 / 0.45)", animation: "hb-drift 12s ease-in-out infinite" }} />
    </div>
  );
}

// Platform 4 — Cyber City. The source design's "Dark Forest" motif (green
// swaying pine silhouettes) is re-tinted cyan/neon here — same silhouette
// shapes read as distant spires under a cyberpunk palette instead of trees,
// matching the cyan accent already used for Cyber City elsewhere in the app.
function Mini4() {
  return (
    <div data-mini style={{ position: "absolute", left: -150, top: -292, width: 300, height: 210, transform: "translateZ(-78px)" }}>
      <div style={{ position: "absolute", left: "18%", bottom: 0, width: 60, height: "78%", clipPath: "polygon(50% 0,100% 100%,0 100%)", background: "linear-gradient(180deg,#0F1B24,#060F14)", animation: "hb-sway 8s ease-in-out infinite", transformOrigin: "50% 100%" }} />
      <div style={{ position: "absolute", left: "42%", bottom: 0, width: 78, height: "94%", clipPath: "polygon(50% 0,100% 100%,0 100%)", background: "linear-gradient(180deg,#122430,#081419)", animation: "hb-sway 10s ease-in-out infinite reverse", transformOrigin: "50% 100%" }} />
      <div style={{ position: "absolute", right: "12%", bottom: 0, width: 54, height: "66%", clipPath: "polygon(50% 0,100% 100%,0 100%)", background: "linear-gradient(180deg,#0E1E27,#071318)", animation: "hb-sway 9s ease-in-out infinite", transformOrigin: "50% 100%" }} />
      <div data-lit style={{ position: "absolute", left: "36%", bottom: "44%", width: 7, height: 7, borderRadius: "50%", background: "oklch(0.9 0.18 195)", boxShadow: "0 0 16px oklch(0.85 0.2 195)", animation: "hb-drift 7s ease-in-out infinite" }} />
      <div data-lit style={{ position: "absolute", right: "26%", bottom: "30%", width: 6, height: 6, borderRadius: "50%", background: "oklch(0.85 0.2 300)", boxShadow: "0 0 14px oklch(0.8 0.22 300)", animation: "hb-drift 10s ease-in-out infinite reverse" }} />
      <div style={{ position: "absolute", left: 0, right: 0, bottom: "6%", height: "30%", background: "linear-gradient(180deg, rgba(120,220,255,0), rgba(120,220,255,.14))", filter: "blur(6px)" }} />
    </div>
  );
}

// Platform 5 — Detective Mystery: a scanning monitor with two evidence
// blips and a breathing status line — reads as a case-file surveillance
// feed, a near-perfect coincidental fit for the source's "Cyber Laboratory"
// screen motif.
function Mini5() {
  return (
    <div data-mini style={{ position: "absolute", left: -150, top: -292, width: 300, height: 210, transform: "translateZ(-78px)" }}>
      <div style={{ position: "absolute", left: "20%", bottom: 0, width: "60%", height: "66%", background: "linear-gradient(180deg,#0F1018,#08080C)", border: "1px solid oklch(0.7 0.16 300 / 0.35)", overflow: "hidden" }}>
        <div style={{ position: "absolute", left: 0, right: 0, height: "22%", background: "linear-gradient(180deg,rgba(150,220,255,0),rgba(150,220,255,.14),rgba(150,220,255,0))", animation: "hb-scan 5s linear infinite" }} />
        <div data-lit style={{ position: "absolute", left: "12%", top: "18%", width: "30%", height: "22%", background: "oklch(0.6 0.16 195 / 0.4)", border: "1px solid oklch(0.85 0.13 195 / 0.5)" }} />
        <div data-lit style={{ position: "absolute", right: "12%", top: "24%", width: "26%", height: "16%", background: "oklch(0.55 0.18 300 / 0.4)", border: "1px solid oklch(0.8 0.15 300 / 0.5)" }} />
      </div>
      <div data-lit style={{ position: "absolute", left: "24%", bottom: "70%", width: "52%", height: 2, background: "oklch(0.9 0.16 195)", boxShadow: "0 0 16px oklch(0.85 0.17 195)", animation: "hb-breathe 2.4s ease-in-out infinite" }} />
    </div>
  );
}

// Platform 6 — Time Travel: aurora shimmer + crystalline shards + falling
// motes — read as temporal fractures/crystal shimmer rather than literal
// snow, matching the scene's clock/crystal imagery.
function Mini6() {
  return (
    <div data-mini style={{ position: "absolute", left: -150, top: -292, width: 300, height: 210, transform: "translateZ(-78px)" }}>
      <div style={{ position: "absolute", left: 0, right: 0, top: "2%", height: "38%", background: "linear-gradient(90deg, rgba(120,255,210,0), oklch(0.8 0.14 165 / 0.35), oklch(0.72 0.16 250 / 0.3), rgba(120,255,210,0))", filter: "blur(12px)", animation: "hb-aurora 9s ease-in-out infinite" }} />
      <div style={{ position: "absolute", left: "28%", bottom: 0, width: "18%", height: "64%", clipPath: "polygon(50% 0,100% 22%,100% 100%,0 100%,0 22%)", background: "linear-gradient(180deg, rgba(215,240,255,.5), rgba(140,190,230,.16))" }} />
      <div style={{ position: "absolute", left: "48%", bottom: 0, width: "22%", height: "82%", clipPath: "polygon(50% 0,100% 18%,100% 100%,0 100%,0 18%)", background: "linear-gradient(180deg, rgba(225,245,255,.6), rgba(150,200,240,.18))" }} />
      <div data-lit style={{ position: "absolute", left: "54%", bottom: "26%", width: "9%", height: "12%", background: "oklch(0.92 0.11 200 / 0.8)", boxShadow: "0 0 18px oklch(0.88 0.13 200)" }} />
      <div style={{ position: "absolute", left: "22%", top: 0, width: 4, height: 4, borderRadius: "50%", background: "rgba(235,248,255,.9)", animation: "hb-snow 6s linear infinite" }} />
      <div style={{ position: "absolute", left: "62%", top: 0, width: 3, height: 3, borderRadius: "50%", background: "rgba(235,248,255,.8)", animation: "hb-snow 8s linear 1.4s infinite" }} />
      <div style={{ position: "absolute", left: "44%", top: 0, width: 3, height: 3, borderRadius: "50%", background: "rgba(235,248,255,.7)", animation: "hb-snow 7s linear 3s infinite" }} />
    </div>
  );
}

const MINIS = [Mini0, Mini1, Mini2, Mini3, Mini4, Mini5, Mini6];

export function CampaignHub() {
  const router = useRouter();
  const solvedLevelIds = useCampaignStore((s) => s.solvedLevelIds);
  const revealedLevelIds = useCampaignStore((s) => s.revealedLevelIds);
  const unlockedLevelIds = useCampaignStore((s) => s.unlockedLevelIds);
  const lastHubSceneIndex = useCampaignStore((s) => s.lastHubSceneIndex);
  const setLastHubSceneIndex = useCampaignStore((s) => s.setLastHubSceneIndex);
  const portalEntered = useCampaignStore((s) => s.portalEntered);
  const setPortalEntered = useCampaignStore((s) => s.setPortalEntered);
  const reset = useCampaignStore((s) => s.reset);

  const sceneStatuses = useMemo(
    () => getSceneStatuses(solvedLevelIds, unlockedLevelIds, revealedLevelIds),
    [solvedLevelIds, unlockedLevelIds, revealedLevelIds],
  );
  const currentIndex = useMemo(() => {
    const idx = sceneStatuses.findIndex((s) => s.status === "current");
    return idx === -1 ? sceneStatuses.length - 1 : idx;
  }, [sceneStatuses]);
  // A task finished by revealing the answer still counts as done — same
  // reasoning as getSceneStatuses above — for both the campaign-complete
  // check and the "X of 35 solved" readout.
  const completedCount = useMemo(
    () => new Set([...solvedLevelIds, ...revealedLevelIds]).size,
    [solvedLevelIds, revealedLevelIds],
  );
  const allSolved = completedCount >= 35;

  // The rAF loop's tick()/applyStates() (below) are defined once inside a
  // mount-only effect for animation continuity, but zustand's persist
  // middleware hydrates from localStorage asynchronously — on first mount
  // the store can still hold its pre-hydration defaults, so sceneStatuses/
  // currentIndex captured directly in that effect's closure would go stale
  // the moment hydration completes and this component re-renders with real
  // data. Keeping the latest values in a ref (synced post-render via this
  // effect, read from inside the rAF loop instead of the closed-over
  // values) keeps the imperative code honest without tearing down and
  // rebuilding the whole scene on every store change.
  const latestRef = useRef({ sceneStatuses, currentIndex, allSolved, solvedCount: completedCount });
  useEffect(() => {
    latestRef.current = { sceneStatuses, currentIndex, allSolved, solvedCount: completedCount };
  });

  const [showEnding, setShowEnding] = useState(false);

  const rootRef = useRef<HTMLDivElement>(null);
  const voidRef = useRef<HTMLCanvasElement>(null);
  const worldRef = useRef<HTMLDivElement>(null);
  const orbRef = useRef<HTMLDivElement>(null);
  const orbBodyRef = useRef<HTMLDivElement>(null);
  const trailRef = useRef<HTMLDivElement>(null);
  const fxRef = useRef<HTMLDivElement>(null);
  const vignetteRef = useRef<HTMLDivElement>(null);
  const portalRef = useRef<HTMLDivElement>(null);
  const portalGlowRef = useRef<HTMLDivElement>(null);
  const portalCoreRef = useRef<HTMLDivElement>(null);
  const portalRunesRef = useRef<HTMLDivElement>(null);
  const constRef = useRef<HTMLCanvasElement>(null);
  const sceneNameRef = useRef<HTMLDivElement>(null);
  const sceneMetaRef = useRef<HTMLDivElement>(null);
  const objectiveRef = useRef<HTMLDivElement>(null);
  const pipsRef = useRef<HTMLDivElement>(null);
  const hintRef = useRef<HTMLDivElement>(null);
  const playLabelRef = useRef<HTMLSpanElement>(null);
  const introRef = useRef<HTMLDivElement>(null);
  const playHoverRef = useRef<{ set: (v: number) => void } | null>(null);
  const hubApiRef = useRef<{
    applyStates: () => void;
    startLeap: (from: number, to: number) => void;
    burst: (i: number, strength: number) => void;
    flash: (a: number) => void;
  } | null>(null);

  // Real navigation target for "enter this scene" — reuses the redirect
  // guard already on /levels/[id] (bounces to the furthest-unlocked task
  // within the scene), so no need to re-derive that logic here.
  function enterScene(sceneIdx: number) {
    if (sceneStatuses[sceneIdx].status === "locked") return;
    router.push(`/levels/${sceneStatuses[sceneIdx].scene.levelIds[0]}`);
  }

  function handlePlayClick() {
    if (allSolved) {
      setShowEnding(true);
      return;
    }
    enterScene(currentIndex);
  }

  function handleReplayJourney() {
    reset();
    router.push("/levels/1");
  }

  useEffect(() => {
    const mouse = { x: 0, y: 0, tx: 0, ty: 0 };
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let vw = window.innerWidth;
    let vh = window.innerHeight;
    let camY = 0;
    let camTarget: number | null = null;
    let intro = reduced ? 1 : 0;
    let flashA = 0;
    let playHover = 0;
    let playEase = 0;
    const timers: ReturnType<typeof setTimeout>[] = [];
    function later(fn: () => void, ms: number) {
      timers.push(setTimeout(fn, ms));
    }
    playHoverRef.current = {
      set: (v: number) => {
        playHover = v;
      },
    };

    type Leap = { a: { x: number; y: number; z: number }; b: { x: number; y: number; z: number }; t: number; dur: number };
    let leap: Leap | null = null;

    const trail = Array.from({ length: 6 }, () => ({ x: 0, y: 0, z: 0 }));
    type Burst = { x: number; y: number; z: number; vx: number; vy: number; life: number };
    let bursts: Burst[] = [];

    type Star = { x: number; y: number; d: number; s: number; ph: number; drift: number };
    type Mote = { x: number; y: number; d: number; vy: number; s: number; ph: number };
    let stars: Star[] = [];
    let motes: Mote[] = [];
    let shoot: { x: number; y: number; vx: number; vy: number; life: number } | null = null;
    let nextShoot = 2600;
    let cStars: Array<{ x: number; y: number; ph: number }> | null = null;

    function initVoid() {
      const n = window.innerWidth < 760 ? 90 : 190;
      stars = Array.from({ length: n }, () => ({
        x: Math.random(), y: Math.random(), d: 0.2 + Math.random() * 0.95,
        s: 0.5 + Math.random() * 1.9, ph: Math.random() * 6.28, drift: (Math.random() - 0.5) * 0.00018,
      }));
      motes = Array.from({ length: 46 }, () => ({
        x: Math.random(), y: Math.random(), d: 0.3 + Math.random() * 0.8,
        vy: -0.00016 - Math.random() * 0.0004, s: 0.8 + Math.random() * 1.8, ph: Math.random() * 6.28,
      }));
    }

    function sizeCanvases() {
      const dpr = Math.min(1.6, window.devicePixelRatio || 1);
      [voidRef.current, constRef.current].forEach((c) => {
        if (!c) return;
        const b = c.getBoundingClientRect();
        c.width = Math.max(1, Math.round(b.width * dpr));
        c.height = Math.max(1, Math.round(b.height * dpr));
        c.getContext("2d")?.setTransform(dpr, 0, 0, dpr, 0, 0);
      });
      vw = window.innerWidth;
      vh = window.innerHeight;
    }

    function plat(i: number): HTMLElement | null {
      const root = worldRef.current;
      return root ? root.querySelector(`[data-plat="${i}"]`) : null;
    }
    function anchor(i: number) {
      if (i >= PLATFORM_POS.length) return PORTAL_POS;
      const p = PLATFORM_POS[i];
      return p ? { x: p.x, y: p.y, z: p.z } : { x: 0, y: -i * STEP, z: 0 };
    }

    function applyStates() {
      const { sceneStatuses: scenes, currentIndex: curIdx, allSolved: solved35, solvedCount: totalSolved } = latestRef.current;
      for (let i = 0; i < 7; i++) {
        const el = plat(i);
        if (!el) continue;
        const status: SceneStatus = scenes[i]?.status ?? "locked";
        const done = status === "solved";
        const isCur = i === curIdx;
        const locked = status === "locked";
        const solvedCount = scenes[i]?.solvedCount ?? 0;

        const mini = el.querySelector<HTMLElement>("[data-mini]");
        if (mini) {
          mini.style.filter = locked ? "brightness(.28) saturate(.35) blur(1.4px)" : done ? "brightness(.82) saturate(1)" : "brightness(1.16) saturate(1.15)";
          mini.style.opacity = locked ? "0.5" : "1";
        }
        el.querySelectorAll<HTMLElement>("[data-lit]").forEach((l) => {
          l.style.opacity = locked ? "0.12" : done ? "0.8" : "1";
        });
        const slab = el.querySelector<HTMLElement>("[data-slab]");
        if (slab) {
          slab.style.boxShadow = isCur
            ? "0 0 90px oklch(0.8 0.14 200 / 0.55), 0 0 60px oklch(0.75 0.15 210 / 0.35) inset"
            : done
              ? "0 0 50px oklch(0.7 0.13 200 / 0.25), 0 0 30px oklch(0.65 0.12 210 / 0.18) inset"
              : "0 0 26px rgba(90,110,160,.14) inset";
          slab.style.borderColor = isCur ? "oklch(0.85 0.13 200 / 0.6)" : done ? "oklch(0.75 0.12 200 / 0.3)" : "rgba(150,170,215,.14)";
          slab.style.cursor = locked ? "default" : "pointer";
        }
        const seal = el.querySelector<HTMLElement>("[data-seal]");
        if (seal) {
          seal.style.opacity = locked ? "1" : "0";
          seal.style.transform = `translate(-50%,-50%) scale(${locked ? 1 : 1.55})`;
        }
        el.querySelectorAll<HTMLElement>("[data-door]").forEach((d, k) => {
          const on = k < solvedCount;
          d.style.background = on ? "linear-gradient(180deg, rgba(255,255,255,.95), oklch(0.85 0.14 195 / 0.7))" : "rgba(190,205,240,.1)";
          d.style.boxShadow = on ? "0 0 18px oklch(0.85 0.15 195 / 0.9)" : "none";
        });
        const carve = el.querySelector<HTMLElement>("[data-carve]");
        if (carve) carve.style.opacity = isCur ? "1" : "0";
      }

      const scene = scenes[Math.min(6, curIdx)]?.scene;
      const solvedCount = scenes[Math.min(6, curIdx)]?.solvedCount ?? 0;
      if (sceneNameRef.current && scene) sceneNameRef.current.textContent = scene.name;
      if (sceneMetaRef.current) sceneMetaRef.current.textContent = `Stair 0${curIdx + 1} / 07 · ${totalSolved} of 35 solved`;
      if (objectiveRef.current) objectiveRef.current.textContent = solved35 ? "The summit portal is awake. Climb into it." : OBJECTIVES[curIdx];
      if (playLabelRef.current) playLabelRef.current.textContent = solved35 ? "Enter the Portal" : "Play Current Room";
      if (pipsRef.current) {
        pipsRef.current.querySelectorAll<HTMLElement>("[data-pip]").forEach((p, k) => {
          const on = k < solvedCount;
          p.style.background = on ? "oklch(0.88 0.13 195)" : "rgba(255,255,255,.16)";
          p.style.boxShadow = on ? "0 0 10px oklch(0.85 0.14 195)" : "none";
        });
      }
    }

    function burst(i: number, strength: number) {
      const a = anchor(i);
      for (let k = 0; k < 46; k++) {
        const ang = Math.random() * 6.2832;
        const sp = (0.6 + Math.random() * 2.6) * strength;
        bursts.push({ x: a.x, y: a.y - 26, z: a.z, vx: Math.cos(ang) * sp, vy: -Math.abs(Math.sin(ang)) * sp * 1.5 - 0.6, life: 1 });
      }
    }
    function flash(a: number) {
      flashA = Math.max(flashA, a);
    }

    function startLeap(from: number, to: number) {
      const a = anchor(from);
      const b = anchor(to);
      leap = { a, b, t: 0, dur: 1750 };
      // Derived from the destination's own anchor Y rather than `to * STEP`
      // — true for every scene platform (they're placed exactly `i * STEP`
      // apart) but not for the portal, which sits further out at a custom
      // offset (-3500 vs the grid's -3290 at index 7).
      camTarget = -b.y;
      later(() => {
        burst(to, 1.2);
        flash(0.4);
        leap = null;
        applyStates();
      }, 1780);
    }

    function drawVoid(t: number) {
      const c = voidRef.current;
      if (!c) return;
      const ctx = c.getContext("2d");
      if (!ctx) return;
      const w = vw;
      const h = vh;
      ctx.clearRect(0, 0, w, h);
      const cy = camY;
      for (const s of stars) {
        const px = (((s.x + s.drift * t * 0.06) % 1) + 1) % 1 * w + mouse.x * 34 * s.d;
        let py = (s.y * h - cy * 0.06 * s.d) % (h + 40);
        if (py < -20) py += h + 40;
        const tw = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(t * 0.0016 + s.ph));
        ctx.fillStyle = `rgba(220,232,255,${(0.12 + s.d * 0.5) * tw})`;
        ctx.beginPath();
        ctx.arc(px, py + mouse.y * 22 * s.d, s.s * (0.5 + s.d * 0.7), 0, 6.2832);
        ctx.fill();
      }
      for (const m of motes) {
        if (!reduced) m.y += m.vy;
        if (m.y < -0.04) {
          m.y = 1.04;
          m.x = Math.random();
        }
        const px = m.x * w + mouse.x * 60 * m.d + Math.sin(t * 0.0006 + m.ph) * 14 * m.d;
        const py = m.y * h + mouse.y * 40 * m.d;
        const al = 0.08 + m.d * 0.28;
        ctx.fillStyle = `rgba(200,220,255,${al.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(px, py, m.s * (0.5 + m.d), 0, 6.2832);
        ctx.fill();
        if (m.d > 0.85) {
          ctx.fillStyle = `rgba(180,210,255,${(al * 0.16).toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(px, py, m.s * 7, 0, 6.2832);
          ctx.fill();
        }
      }
      if (!shoot && t > nextShoot) {
        shoot = { x: Math.random() * w * 0.7, y: Math.random() * h * 0.4, vx: 5.4 + Math.random() * 3, vy: 2.1 + Math.random(), life: 1 };
        nextShoot = t + 7000 + Math.random() * 9000;
      }
      if (shoot) {
        shoot.x += shoot.vx;
        shoot.y += shoot.vy;
        shoot.life -= 0.012;
        if (shoot.life <= 0) shoot = null;
        else {
          const g = ctx.createLinearGradient(shoot.x, shoot.y, shoot.x - shoot.vx * 22, shoot.y - shoot.vy * 22);
          g.addColorStop(0, `rgba(255,255,255,${(0.85 * shoot.life).toFixed(3)})`);
          g.addColorStop(1, "rgba(255,255,255,0)");
          ctx.strokeStyle = g;
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.moveTo(shoot.x, shoot.y);
          ctx.lineTo(shoot.x - shoot.vx * 22, shoot.y - shoot.vy * 22);
          ctx.stroke();
        }
      }
      if (flashA > 0.002) {
        ctx.fillStyle = `rgba(220,238,255,${(flashA * 0.5).toFixed(3)})`;
        ctx.fillRect(0, 0, w, h);
        flashA *= 0.9;
      }
    }

    function drawConst(t: number) {
      const c = constRef.current;
      if (!c) return;
      const b = c.getBoundingClientRect();
      const w = b.width;
      const h = b.height;
      if (!w || !h) return;
      const dpr = Math.min(1.6, window.devicePixelRatio || 1);
      if (Math.abs(c.width - Math.round(w * dpr)) > 2) {
        c.width = Math.round(w * dpr);
        c.height = Math.round(h * dpr);
        c.getContext("2d")?.setTransform(dpr, 0, 0, dpr, 0, 0);
      }
      const ctx = c.getContext("2d");
      if (!ctx) return;
      ctx.clearRect(0, 0, w, h);
      if (!cStars) {
        cStars = Array.from({ length: 35 }, (_, i) => {
          const ring = i < 12 ? 0 : i < 24 ? 1 : 2;
          const idx = ring === 0 ? i : ring === 1 ? i - 12 : i - 24;
          const cnt = ring === 0 ? 12 : ring === 1 ? 12 : 11;
          const ang = (idx / cnt) * 6.2832 - 1.57;
          const rr = [0.44, 0.29, 0.13][ring];
          return { x: 0.5 + Math.cos(ang) * rr * 0.72, y: 0.5 + Math.sin(ang) * rr, ph: Math.random() * 6.28 };
        });
      }
      const lit = latestRef.current.solvedCount;
      ctx.strokeStyle = "rgba(150,200,255,0.25)";
      ctx.lineWidth = 1;
      for (let i = 1; i < lit; i++) {
        const a = cStars[i - 1];
        const p = cStars[i];
        ctx.beginPath();
        ctx.moveTo(a.x * w, a.y * h);
        ctx.lineTo(p.x * w, p.y * h);
        ctx.stroke();
      }
      cStars.forEach((s, i) => {
        const on = i < lit;
        const tw = 0.6 + 0.4 * Math.sin(t * 0.002 + s.ph);
        ctx.beginPath();
        ctx.arc(s.x * w, s.y * h, on ? 2.3 * tw + 0.9 : 1.2, 0, 6.2832);
        ctx.fillStyle = on ? `rgba(245,252,255,${(0.9 * tw).toFixed(2)})` : "rgba(170,190,225,0.2)";
        if (on) {
          ctx.shadowColor = "rgba(150,215,255,0.9)";
          ctx.shadowBlur = 10;
        }
        ctx.fill();
        ctx.shadowBlur = 0;
      });
    }

    let raf = 0;
    const t0 = performance.now();
    function tick(now: number) {
      const t = now - t0;
      const m = mouse;
      m.x += (m.tx - m.x) * 0.05;
      m.y += (m.ty - m.y) * 0.05;
      const root = rootRef.current;

      if (intro < 1 && reduced) intro = 1;
      else if (intro < 1) intro = Math.min(1, intro + 0.0055);
      const ie = 1 - Math.pow(1 - intro, 3);
      const iv = introRef.current;
      if (iv) {
        iv.style.opacity = Math.max(0, 1 - ie * 1.25).toFixed(3);
        iv.style.transform = `scale(${(1 + ie * 0.5).toFixed(3)})`;
      }

      if (camTarget !== null) {
        const d = camTarget - window.scrollY;
        if (Math.abs(d) < 1.5) {
          window.scrollTo(0, camTarget);
          camTarget = null;
        } else window.scrollTo(0, window.scrollY + d * 0.075);
      }
      camY = window.scrollY;

      const world = worldRef.current;
      const breathe = reduced ? 0 : Math.sin(t * 0.00042) * 9;
      const breatheR = reduced ? 0 : Math.sin(t * 0.00031 + 1) * 0.55;
      const vwNow = window.innerWidth;
      const vhNow = window.innerHeight;
      const s = Math.max(0.46, Math.min(1, (vwNow - 430) / 720, (vhNow - 296) / 470));
      const shiftX = Math.max(0, 430 + 356 * s - vwNow / 2);
      if (world) {
        const zoom = (1 - ie) * -520;
        world.style.transform =
          `translate3d(${(shiftX - m.x * 26).toFixed(1)}px,${(camY * s + breathe + (1 - ie) * 210).toFixed(1)}px,${zoom.toFixed(0)}px) ` +
          `rotateY(${(m.x * 4 + breatheR).toFixed(2)}deg) rotateX(${(-m.y * 3 + breatheR * 0.4).toFixed(2)}deg) ` +
          `scale3d(${s.toFixed(3)},${s.toFixed(3)},${s.toFixed(3)})`;
      }
      if (root) {
        root.querySelectorAll<HTMLElement>("[data-depth]").forEach((el) => {
          const d = parseFloat(el.getAttribute("data-depth") || "0") || 0;
          el.style.transform = `translate3d(${(-m.x * 52 * d).toFixed(2)}px,${(-m.y * 36 * d - camY * 0.05 * d).toFixed(2)}px,0)`;
        });
      }

      // Once every task is done, the ball's rest position is the portal —
      // currentIndex itself stays clamped at the last real scene forever
      // (there's no "current" scene status left to find), so without this
      // the ball would snap back down to the last platform the instant the
      // portal-leap animation finishes.
      const a = anchor(latestRef.current.allSolved ? PLATFORM_POS.length : latestRef.current.currentIndex);
      let ox = a.x;
      let oy = a.y - 34;
      let oz = a.z + 26;
      let squash = 0;
      let stretch = 0;
      if (leap) {
        leap.t = Math.min(1, leap.t + 16.7 / leap.dur);
        const p = leap.t;
        const e = p < 0.18 ? p / 0.18 : 1;
        const k = 1 - Math.pow(1 - p, 2.2);
        const A = leap.a;
        const B = leap.b;
        ox = A.x + (B.x - A.x) * k;
        oz = A.z + (B.z - A.z) * k;
        const base = A.y - 34 + (B.y - 34 - (A.y - 34)) * k;
        oy = base - Math.sin(Math.PI * Math.min(1, p * 1.02)) * 230;
        stretch = p < 0.3 ? ((0.3 - p) / 0.3) * 0.35 : p > 0.82 ? 0 : 0.12;
        squash = p > 0.9 ? ((p - 0.9) / 0.1) * 0.4 : 0;
        if (e < 1) {
          ox = A.x;
          oz = A.z;
        }
      } else if (!reduced) {
        const bt = (t % 1600) / 1600;
        const hgt = Math.pow(Math.sin(Math.min(1, bt / 0.62) * Math.PI), 0.85) * 62;
        oy -= hgt;
        squash = bt > 0.62 ? Math.max(0, Math.sin(((bt - 0.62) / 0.38) * Math.PI)) * 0.34 : 0;
        stretch = bt < 0.16 ? ((0.16 - bt) / 0.16) * 0.2 : 0;
        ox += m.x * 12;
        oz += -m.y * 6;
        oy += (1 - ie) * -1400;
      }
      const orbEl = orbRef.current;
      const body = orbBodyRef.current;
      if (orbEl) orbEl.style.transform = `translate3d(${ox.toFixed(1)}px,${oy.toFixed(1)}px,${oz.toFixed(1)}px)`;
      if (body) {
        const sx = 1 + squash * 0.55 - stretch * 0.4;
        const sy = 1 - squash * 0.4 + stretch * 0.55;
        body.style.transform = `scale(${sx.toFixed(3)},${sy.toFixed(3)})`;
        const glow = leap ? 1.4 : 1 + playEase * 0.35;
        body.style.filter = `brightness(${glow.toFixed(2)})`;
      }
      for (let i = trail.length - 1; i > 0; i--) {
        trail[i].x += (trail[i - 1].x - trail[i].x) * 0.34;
        trail[i].y += (trail[i - 1].y - trail[i].y) * 0.34;
        trail[i].z += (trail[i - 1].z - trail[i].z) * 0.34;
      }
      trail[0].x += (ox - trail[0].x) * 0.5;
      trail[0].y += (oy - trail[0].y) * 0.5;
      trail[0].z += (oz - trail[0].z) * 0.5;
      const trailEl = trailRef.current;
      if (trailEl) {
        const kids = trailEl.children;
        for (let i = 0; i < kids.length; i++) {
          const p = trail[i];
          const sc = 1 - i * 0.12;
          (kids[i] as HTMLElement).style.transform = `translate3d(${p.x.toFixed(1)}px,${p.y.toFixed(1)}px,${p.z.toFixed(1)}px) scale(${sc.toFixed(2)})`;
          (kids[i] as HTMLElement).style.opacity = `${((leap ? 0.85 : 0.4) * (1 - i / kids.length)).toFixed(3)}`;
        }
      }

      playEase += (playHover - playEase) * 0.08;
      const carve = plat(latestRef.current.currentIndex)?.querySelector<HTMLElement>("[data-carve]");
      if (carve) {
        carve.style.boxShadow = `0 0 ${(18 + playEase * 90).toFixed(0)}px oklch(0.9 0.15 85 / ${(0.4 + playEase * 0.6).toFixed(2)})`;
        carve.style.background = `linear-gradient(180deg, rgba(255,240,205,${(0.35 + playEase * 0.6).toFixed(2)}), oklch(0.85 0.15 80 / ${(0.2 + playEase * 0.7).toFixed(2)}))`;
        carve.style.height = `${(10 + playEase * 26).toFixed(1)}px`;
      }

      const fx = fxRef.current;
      if (fx && bursts.length) {
        bursts = bursts.filter((b) => {
          b.x += b.vx;
          b.y += b.vy;
          b.vy += 0.075;
          b.life -= 0.016;
          return b.life > 0;
        });
        if (world) {
          let node = world.querySelector<HTMLElement>("[data-burst]");
          if (!node) {
            node = document.createElement("div");
            node.setAttribute("data-burst", "");
            node.style.cssText = "position:absolute;left:0;top:0;width:0;height:0;transform-style:preserve-3d";
            world.appendChild(node);
          }
          while (node.children.length < bursts.length) {
            const d = document.createElement("div");
            d.style.cssText =
              "position:absolute;left:-2.5px;top:-2.5px;width:5px;height:5px;border-radius:50%;background:radial-gradient(circle,#fff,oklch(0.85 0.14 195 / .6) 55%,rgba(255,255,255,0) 75%)";
            node.appendChild(d);
          }
          for (let i = 0; i < node.children.length; i++) {
            const b = bursts[i];
            const el = node.children[i] as HTMLElement;
            if (!b) {
              el.style.opacity = "0";
              continue;
            }
            el.style.opacity = b.life.toFixed(2);
            el.style.transform = `translate3d(${b.x.toFixed(1)}px,${b.y.toFixed(1)}px,${b.z.toFixed(1)}px) scale(${(0.6 + b.life).toFixed(2)})`;
          }
        }
      }

      const wake = latestRef.current.allSolved ? 1 : 0;
      const pg = portalGlowRef.current;
      const pc = portalCoreRef.current;
      const pr = portalRunesRef.current;
      const pulse = 0.85 + 0.15 * Math.sin(t * 0.0014);
      if (pg) pg.style.opacity = (0.1 + wake * 0.8 * pulse).toFixed(3);
      if (pc) pc.style.opacity = (0.08 + wake * 0.9 * pulse).toFixed(3);
      if (pr) pr.style.opacity = (0.3 + wake * 0.7).toFixed(3);

      const hint = hintRef.current;
      if (hint) {
        const s2 = allSolved ? "The summit is awake" : "Scroll to climb · the summit is above";
        if (hint.textContent !== s2) hint.textContent = s2;
      }

      drawVoid(t);
      drawConst(t);
      raf = requestAnimationFrame(tick);
    }

    const onMove = (e: MouseEvent) => {
      mouse.tx = (e.clientX / window.innerWidth) * 2 - 1;
      mouse.ty = (e.clientY / window.innerHeight) * 2 - 1;
    };
    window.addEventListener("mousemove", onMove, { passive: true });
    const onResize = () => sizeCanvases();
    window.addEventListener("resize", onResize);

    initVoid();
    sizeCanvases();
    window.scrollTo(0, latestRef.current.currentIndex * STEP);
    applyStates();

    // Exposed so the leap-trigger effect below (which reacts to real store
    // data becoming available/changing, including post-hydration) can drive
    // this same imperative machinery without re-running this whole setup.
    hubApiRef.current = { applyStates, startLeap, burst, flash };

    raf = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("resize", onResize);
      timers.forEach((tm) => clearTimeout(tm));
      hubApiRef.current = null;
    };
    // Deliberately mount-only: this rAF loop/canvas/listener setup only
    // needs to happen once. It reads live data through latestRef (updated
    // every render) instead of closing over sceneStatuses/currentIndex
    // directly, so it doesn't need those in the dependency array — see the
    // latestRef comment above for why a stale closure would otherwise be a
    // real bug here (zustand-persist hydrates from localStorage async).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // applyStates() (defined inside the mount effect above) is otherwise only
  // called once, pre-hydration, plus again from inside a completed leap's
  // callback. That leaves exactly one real gap: zustand's persist
  // middleware hydrates asynchronously, and if the hydrated data requires
  // no leap (the player is already caught up — same currentIndex as
  // lastHubSceneIndex, or already viewed the ending with portalEntered
  // already true), nothing ever re-syncs the displayed scene name/solved
  // count/pips/door-lights away from their pre-hydration defaults — they'd
  // stay frozen at "0 of 35 solved" forever despite the real data already
  // being loaded. Re-running applyStates() whenever the underlying reactive
  // data changes (hydration completing being the main real-world trigger)
  // closes that gap without duplicating any of its logic.
  useEffect(() => {
    hubApiRef.current?.applyStates();
  }, [sceneStatuses, currentIndex, allSolved, completedCount]);

  // Runs after the mount effect (same commit, later in source order) and
  // again whenever currentIndex or lastHubSceneIndex changes. Detects "the
  // real current scene is ahead of what this hub last showed" (a scene was
  // completed elsewhere, on /levels/[id], since the last hub visit) and
  // plays the climb animation for it exactly once per advance.
  //
  // Deliberately compares the two *live* store values directly every time,
  // with no cached ref — an earlier version seeded a ref from
  // `lastHubSceneIndex` once, on whichever invocation happened to run
  // first. Since zustand's persist middleware hydrates from localStorage
  // asynchronously, that first invocation can run pre-hydration (both
  // values still at their defaults) and the cached copy is never refreshed
  // once the real persisted value arrives — so a returning player who was
  // already caught up (lastHubSceneIndex === currentIndex, both non-zero)
  // could still see a spurious leap, or a player with genuine unseen
  // progress could see none, depending on which default happened to match.
  // Comparing the live values on every run sidesteps that entirely: both
  // read consistently from the same (possibly still-default,
  // possibly-just-hydrated) store snapshot, so pre-hydration they're
  // trivially equal (no trigger) and post-hydration they reflect reality.
  // This is also naturally safe under React Strict Mode's dev-only
  // double-invoke (setup → cleanup → setup): the first invocation's timers
  // get cancelled before firing and never mutate anything, so the second,
  // real invocation schedules its own uncancelled timers against the exact
  // same live values — nothing to poison.
  useEffect(() => {
    if (currentIndex > lastHubSceneIndex && hubApiRef.current) {
      const from = lastHubSceneIndex;
      hubApiRef.current.burst(from, 1.7);
      hubApiRef.current.flash(0.75);
      window.scrollTo(0, from * STEP);
      const leapTimer = setTimeout(() => hubApiRef.current?.startLeap(from, currentIndex), 200);
      const persistTimer = setTimeout(() => setLastHubSceneIndex(currentIndex), 200 + 1900);
      return () => {
        clearTimeout(leapTimer);
        clearTimeout(persistTimer);
      };
    }
  }, [currentIndex, lastHubSceneIndex, setLastHubSceneIndex]);

  // Same shape and reasoning as the scene-to-scene leap effect above, for
  // the one-time "every task is done" transition: leaps the ball from the
  // last real platform up into the portal, then reveals the ending
  // cinematic once it lands. Compares live `allSolved`/`portalEntered`
  // directly rather than caching either in a ref, for the same
  // pre-hydration-staleness reason. `portalEntered` (persisted) means a
  // returning player who already finished the campaign doesn't see this
  // replay automatically — the "Enter the Portal" button (handlePlayClick)
  // opens the cinematic directly for them instead.
  useEffect(() => {
    if (allSolved && !portalEntered && hubApiRef.current) {
      const lastPlatform = PLATFORM_POS.length - 1;
      const portalIndex = PLATFORM_POS.length;
      hubApiRef.current.burst(lastPlatform, 1.7);
      hubApiRef.current.flash(0.75);
      window.scrollTo(0, lastPlatform * STEP);
      const leapTimer = setTimeout(() => hubApiRef.current?.startLeap(lastPlatform, portalIndex), 200);
      const showTimer = setTimeout(() => setShowEnding(true), 200 + 1780);
      const persistTimer = setTimeout(() => setPortalEntered(true), 200 + 1900);
      return () => {
        clearTimeout(leapTimer);
        clearTimeout(showTimer);
        clearTimeout(persistTimer);
      };
    }
  }, [allSolved, portalEntered, setPortalEntered]);

  return (
    <div
      ref={rootRef}
      className={`${sora.variable} ${plexMono.variable}`}
      style={{ position: "relative", background: "#07070A", color: "#ECEBF0", fontFamily: "var(--font-sora), system-ui, sans-serif" }}
    >
      <style>{`
        @media (prefers-reduced-motion: reduce) {
          [data-mini], [data-lit] { animation: none !important; }
        }
        /* The source design assumes a wide preview viewport — the top/bottom
           HUD rows have no fallback for a screen too narrow to fit the
           objective card and the play button side by side, which clips the
           button's text against its own overflow:hidden. Below this width
           both HUD rows stack instead of forcing everything into one row. */
        @media (max-width: 640px) {
          .hub-top-hud, .hub-bottom-hud { padding: 16px !important; }
          .hub-top-card { max-width: calc(100vw - 32px) !important; padding: 14px 16px !important; gap: 10px !important; }
          .hub-const-canvas { width: 100% !important; height: auto !important; aspect-ratio: 236 / 104; }
          .hub-bottom-hud { flex-direction: column !important; align-items: stretch !important; gap: 12px !important; }
          .hub-objective-card { max-width: 100% !important; }
          .hub-play-col { align-items: stretch !important; }
          .hub-hint { display: none; }
          .hub-play-btn { width: 100% !important; padding: 16px 24px !important; font-size: 14px !important; text-align: center; }
        }
      `}</style>

      <div style={{ position: "fixed", inset: 0, overflow: "hidden", perspective: "1250px", perspectiveOrigin: "50% 46%", zIndex: 1 }}>
        <canvas ref={voidRef} style={{ position: "absolute", inset: 0, width: "100%", height: "100%" }} />
        <div data-depth="0.16" style={{ position: "absolute", left: "-10%", top: "6%", width: "60vw", height: "60vw", borderRadius: "50%", background: "radial-gradient(circle, oklch(0.42 0.16 285 / 0.42), rgba(7,7,10,0) 66%)", filter: "blur(26px)", animation: "hb-drift 22s ease-in-out infinite" }} />
        <div data-depth="0.26" style={{ position: "absolute", right: "-14%", bottom: "-8%", width: "66vw", height: "66vw", borderRadius: "50%", background: "radial-gradient(circle, oklch(0.44 0.14 210 / 0.34), rgba(7,7,10,0) 66%)", filter: "blur(30px)", animation: "hb-drift 28s ease-in-out infinite reverse" }} />
        <div data-depth="0.42" style={{ position: "absolute", left: 0, right: 0, bottom: "-6%", height: "46vh", background: "linear-gradient(180deg, rgba(120,150,220,0), rgba(120,150,220,.1))", filter: "blur(30px)" }} />

        <div ref={worldRef} style={{ position: "absolute", left: "50%", top: "56%", width: 0, height: 0, transformStyle: "preserve-3d", willChange: "transform" }}>
          {PLATFORM_POS.map((pos, i) => {
            const Mini = MINIS[i];
            return (
              <div
                key={i}
                data-plat={i}
                data-x={pos.x}
                style={{ position: "absolute", left: 0, top: 0, width: 0, height: 0, transformStyle: "preserve-3d", transform: `translate3d(${pos.x}px,${pos.y}px,${pos.z}px)` }}
              >
                <div
                  data-slab
                  onClick={() => enterScene(i)}
                  style={{ position: "absolute", left: -215, top: -88, width: 430, height: 176, borderRadius: 18, border: "1px solid rgba(150,170,215,.14)", background: "linear-gradient(170deg,#181822,#0A0A10 62%)", transform: "rotateX(70deg)", transformStyle: "preserve-3d" }}
                >
                  <SlabRings />
                  <SlabDoors />
                  <div data-carve style={{ position: "absolute", left: "50%", top: 30, width: 152, height: 10, transform: "translateX(-50%)", borderRadius: 7, background: "linear-gradient(180deg, rgba(255,240,205,.35), oklch(0.85 0.15 80 / 0.2))", opacity: 0, transition: "height .5s cubic-bezier(.2,.8,.2,1)" }} />
                  <div data-seal style={{ position: "absolute", left: "50%", top: "50%", width: 320, height: 320, transform: "translate(-50%,-50%)", borderRadius: "50%", background: "radial-gradient(circle, oklch(0.45 0.16 290 / 0.4), rgba(7,7,10,.78) 60%)", border: "1px solid oklch(0.7 0.16 300 / 0.32)", opacity: 0, transition: "opacity .9s ease, transform .9s ease" }}>
                    <div style={{ position: "absolute", left: "50%", top: "50%", width: 210, height: 210, transform: "translate(-50%,-50%)", borderRadius: "50%", border: "1px dashed oklch(0.8 0.15 300 / 0.5)", animation: "hb-spinRev 26s linear infinite" }} />
                    <div style={{ position: "absolute", left: "50%", top: "50%", width: 96, height: 96, transform: "translate(-50%,-50%) rotate(45deg)", border: "1px solid oklch(0.85 0.14 300 / 0.6)", boxShadow: "0 0 30px oklch(0.7 0.18 300 / 0.5)" }} />
                  </div>
                </div>
                <div style={{ position: "absolute", left: -170, top: 64, width: 340, height: 40, borderRadius: "50%", background: "radial-gradient(closest-side, rgba(140,180,255,.16), rgba(7,7,10,0) 80%)", filter: "blur(8px)" }} />
                <Mini />
              </div>
            );
          })}

          <div ref={portalRef} style={{ position: "absolute", left: 0, top: 0, width: 0, height: 0, transformStyle: "preserve-3d", transform: "translate3d(0,-3500px,-140px)" }}>
            <div ref={portalGlowRef} style={{ position: "absolute", left: -320, top: -320, width: 640, height: 640, borderRadius: "50%", background: "radial-gradient(circle, rgba(255,255,255,.9), oklch(0.8 0.15 195 / 0.5) 26%, oklch(0.6 0.2 300 / 0.25) 52%, rgba(7,7,10,0) 74%)", opacity: 0.12 }} />
            <div style={{ position: "absolute", left: -150, top: -260, width: 300, height: 420, borderRadius: "150px 150px 20px 20px", border: "1px solid oklch(0.8 0.15 250 / 0.5)", background: "linear-gradient(180deg, oklch(0.3 0.14 285 / 0.5), rgba(7,7,10,.7))", overflow: "hidden" }}>
              <div ref={portalCoreRef} style={{ position: "absolute", inset: 8, borderRadius: "142px 142px 14px 14px", background: "radial-gradient(60% 60% at 50% 60%, rgba(255,255,255,.85), oklch(0.75 0.16 250 / 0.5) 40%, rgba(7,7,10,0) 74%)", opacity: 0.1 }} />
            </div>
            <div ref={portalRunesRef} style={{ position: "absolute", left: -190, top: -190, width: 380, height: 380, borderRadius: "50%", border: "1px dashed oklch(0.8 0.15 195 / 0.35)", animation: "hb-spin 60s linear infinite", opacity: 0.35 }} />
            <div style={{ position: "absolute", left: -240, top: -100, width: 480, height: 200, borderRadius: "50%", background: "radial-gradient(circle, rgba(210,225,255,.16), rgba(7,7,10,0) 70%)", filter: "blur(14px)" }} />
            <div style={{ position: "absolute", left: -140, top: 186, width: 280, height: 16, borderRadius: "50%", background: "rgba(200,220,255,.12)", filter: "blur(6px)" }} />
          </div>

          <div ref={trailRef} style={{ position: "absolute", left: 0, top: 0, width: 0, height: 0, transformStyle: "preserve-3d" }}>
            {[195, 210, 240, 270, 290, 300].map((hue, i) => (
              <div
                key={i}
                style={{ position: "absolute", left: -9, top: -9, width: 18, height: 18, borderRadius: "50%", background: `radial-gradient(circle, rgba(255,255,255,${(0.8 - i * 0.1).toFixed(2)}), oklch(0.8 0.15 ${hue} / ${(0.4 - i * 0.03).toFixed(2)}) 45%, rgba(255,255,255,0) 72%)` }}
              />
            ))}
          </div>

          <div ref={orbRef} style={{ position: "absolute", left: 0, top: 0, width: 0, height: 0, transformStyle: "preserve-3d", willChange: "transform" }}>
            <div
              ref={orbBodyRef}
              style={{
                position: "absolute", left: -19, top: -19, width: 38, height: 38, borderRadius: "50%",
                background: "radial-gradient(circle at 38% 32%, #FFFFFF, oklch(0.92 0.1 195) 34%, oklch(0.72 0.17 250) 72%, oklch(0.55 0.2 300) 100%)",
                boxShadow: "0 0 30px rgba(255,255,255,.75), 0 0 90px oklch(0.7 0.17 235 / 0.7), 0 0 160px oklch(0.6 0.2 280 / 0.4)",
              }}
            />
            <div style={{ position: "absolute", left: -70, top: -70, width: 140, height: 140, borderRadius: "50%", background: "radial-gradient(circle, oklch(0.85 0.13 205 / 0.28), rgba(7,7,10,0) 68%)", animation: "hb-breathe 3.4s ease-in-out infinite", pointerEvents: "none" }} />
          </div>
        </div>

        <div ref={fxRef} style={{ position: "absolute", inset: 0, pointerEvents: "none" }} />
        <div ref={vignetteRef} style={{ position: "absolute", inset: 0, pointerEvents: "none", background: "radial-gradient(110% 78% at 50% 46%, rgba(7,7,10,0) 42%, rgba(7,7,10,.82) 100%)" }} />
      </div>

      {/* Top HUD */}
      <div className="hub-top-hud" style={{ position: "fixed", top: 0, left: 0, right: 0, zIndex: 12, display: "flex", justifyContent: "space-between", alignItems: "flex-start", padding: "26px 30px", pointerEvents: "none" }}>
        <div className="hub-top-card" style={{ display: "flex", flexDirection: "column", gap: 14, padding: "18px 20px", borderRadius: 22, background: "rgba(255,255,255,.045)", border: "1px solid rgba(255,255,255,.1)", backdropFilter: "blur(18px)", boxShadow: "0 20px 60px rgba(0,0,0,.45)", pointerEvents: "auto", maxWidth: "calc(100vw - 60px)" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 11 }}>
            <div style={{ width: 9, height: 9, transform: "rotate(45deg)", background: "oklch(0.85 0.14 195)", boxShadow: "0 0 14px oklch(0.82 0.15 195)", flexShrink: 0 }} />
            <span style={{ fontFamily: "var(--font-plex-mono), monospace", fontSize: "10.5px", letterSpacing: ".28em", textTransform: "uppercase", color: "rgba(236,235,240,.62)" }}>EscapeVerse</span>
          </div>
          <div>
            <div ref={sceneNameRef} style={{ fontSize: 22, fontWeight: 700, letterSpacing: "-0.02em" }}>Haunted Mansion</div>
            <div ref={sceneMetaRef} style={{ marginTop: 4, fontFamily: "var(--font-plex-mono), monospace", fontSize: "10.5px", letterSpacing: ".18em", textTransform: "uppercase", color: "oklch(0.85 0.13 195)" }}>
              Stair 01 / 07 · 0 of 35 solved
            </div>
          </div>
          <canvas ref={constRef} className="hub-const-canvas" style={{ width: 236, height: 104, maxWidth: "100%", display: "block", opacity: 0.95 }} />
          <div style={{ fontFamily: "var(--font-plex-mono), monospace", fontSize: "9.5px", letterSpacing: ".2em", textTransform: "uppercase", color: "rgba(236,235,240,.35)" }}>Constellation · the emblem completes at 35</div>
        </div>
      </div>

      {/* Bottom HUD */}
      <div className="hub-bottom-hud" style={{ position: "fixed", bottom: 0, left: 0, right: 0, zIndex: 12, display: "flex", justifyContent: "space-between", alignItems: "flex-end", gap: 20, padding: "26px 30px", pointerEvents: "none" }}>
        <div className="hub-objective-card" style={{ maxWidth: 330, padding: "16px 20px", borderRadius: 20, background: "rgba(255,255,255,.04)", border: "1px solid rgba(255,255,255,.09)", backdropFilter: "blur(18px)", pointerEvents: "auto" }}>
          <div style={{ fontFamily: "var(--font-plex-mono), monospace", fontSize: "9.5px", letterSpacing: ".26em", textTransform: "uppercase", color: "oklch(0.85 0.13 195)" }}>Current objective</div>
          <div ref={objectiveRef} style={{ marginTop: 9, fontSize: "14.5px", fontWeight: 200, lineHeight: 1.55, color: "rgba(236,235,240,.82)" }}>
            {OBJECTIVES[0]}
          </div>
          <div ref={pipsRef} style={{ marginTop: 14, display: "flex", gap: 6 }}>
            {Array.from({ length: 5 }, (_, k) => (
              <span key={k} data-pip style={{ width: 26, height: 3, borderRadius: 2, background: "rgba(255,255,255,.16)" }} />
            ))}
          </div>
        </div>

        <div className="hub-play-col" style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: 12, pointerEvents: "auto", flexShrink: 0 }}>
          <div ref={hintRef} className="hub-hint" style={{ fontFamily: "var(--font-plex-mono), monospace", fontSize: "9.5px", letterSpacing: ".22em", textTransform: "uppercase", color: "rgba(236,235,240,.4)", textAlign: "right", whiteSpace: "nowrap" }}>
            Scroll to climb · the summit is above
          </div>
          <button
            onClick={handlePlayClick}
            onMouseEnter={() => playHoverRef.current?.set(1)}
            onMouseLeave={() => playHoverRef.current?.set(0)}
            className="hub-play-btn"
            style={{
              position: "relative", overflow: "hidden", border: 0, cursor: "pointer", padding: "20px 40px", borderRadius: 999, whiteSpace: "nowrap",
              fontFamily: "var(--font-sora), sans-serif", fontSize: 16, fontWeight: 700, letterSpacing: "-0.01em", color: "#07060B",
              background: "linear-gradient(100deg, #FFFFFF, oklch(0.9 0.11 195) 52%, oklch(0.84 0.13 300))",
              boxShadow: "0 18px 70px oklch(0.7 0.16 245 / 0.55)", transition: "box-shadow .5s ease",
            }}
          >
            <span ref={playLabelRef}>Play Current Room</span>
          </button>
        </div>
      </div>

      <div ref={introRef} style={{ position: "fixed", inset: 0, zIndex: 20, pointerEvents: "none" }}>
        <div style={{ position: "absolute", inset: 0, background: "radial-gradient(70% 50% at 30% 60%, rgba(190,205,235,.5), rgba(7,7,10,0) 70%), radial-gradient(60% 44% at 74% 40%, rgba(175,195,230,.45), rgba(7,7,10,0) 70%), linear-gradient(180deg, rgba(7,7,10,.9), rgba(7,7,10,.4))" }} />
      </div>

      {showEnding && <EscapeVerseEnding onReplay={handleReplayJourney} onClose={() => setShowEnding(false)} />}

      <div style={{ position: "relative", zIndex: 0, height: 4400, pointerEvents: "none" }} />
    </div>
  );
}
