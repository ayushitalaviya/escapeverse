"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { sora, plexMono } from "@/lib/fonts";

// One real screenshot per world (public/scenes/Landing Page/<slug>.png),
// framed consistently and anchored to the right side of every world panel.
function WorldImage({ src, alt, accent }: { src: string; alt: string; accent: string }) {
  return (
    <div
      data-wl="0.4"
      className="ev-world-image"
      style={{
        position: "relative", flex: "0 0 clamp(260px,36vw,520px)", aspectRatio: "4 / 3", alignSelf: "center",
        clipPath: "polygon(6% 0,100% 0,100% 88%,94% 100%,0 100%,0 12%)",
        border: `1px solid ${accent}`, boxShadow: `0 40px 100px rgba(0,0,0,.55), 0 0 70px ${accent}`,
        overflow: "hidden", background: "#0B0A10",
      }}
    >
      <Image src={src} alt={alt} fill sizes="(max-width: 768px) 80vw, 40vw" style={{ objectFit: "cover" }} />
      <div style={{ position: "absolute", inset: 0, background: "linear-gradient(200deg, rgba(0,0,0,0) 55%, rgba(9,9,9,.5))" }} />
    </div>
  );
}

// Ported from a Claude Design Tool (.dc.html) scrollytelling landing page.
// The original expressed all interaction via a runtime that interpreted a
// custom template DSL (ref="{{ }}", style-hover="...", {{ }} interpolation).
// That runtime isn't something to ship — this file reimplements the same
// behavior with real React: useState for the handful of values that drive
// conditional rendering (hover indices, the secret note), and a single
// requestAnimationFrame loop mutating refs directly for everything else
// (parallax, canvas particle field, the 3D hallway/door transforms) — the
// same direct-ref-mutation technique any perf-sensitive scroll animation in
// React uses instead of re-rendering on every frame.

const PUZZLE_TYPES = [
  { label: "Riddles", detail: "Language that hides a lock.", hue: "195", accent: "oklch(0.85 0.14 195)" },
  { label: "Logic", detail: "Circuits that only close in order.", hue: "250", accent: "oklch(0.8 0.14 250)" },
  { label: "Math", detail: "Numbers orbiting a missing sum.", hue: "300", accent: "oklch(0.78 0.16 300)" },
  { label: "Word Play", detail: "Letters that explode into meaning.", hue: "165", accent: "oklch(0.8 0.14 165)" },
  { label: "Patterns", detail: "Geometry morphing toward a rule.", hue: "85", accent: "oklch(0.86 0.11 85)" },
];

// Real task counts per tier (10 / 10 / 15 — see TIERS + SCENES in
// campaign-levels.ts) and honest pacing copy. The design's original hint
// claims ("Two hints total", "No hints") don't match how hints actually
// work: one shared pool of TOTAL_GAME_HINTS (8) across the whole campaign,
// not a per-tier allowance — so pacing copy stands in for that instead.
const DIFFICULTIES = [
  { level: "Level 01", name: "Medium Easy", hue: "155", detail: "2 worlds · 10 tasks", pace: "~30–40 minutes · Softer curve" },
  { level: "Level 02", name: "Medium", hue: "250", detail: "2 worlds · 10 tasks", pace: "~50–70 minutes · Steeper curve" },
  { level: "Level 03", name: "Hard", hue: "330", detail: "3 worlds · 15 tasks", pace: "~90 minutes+ · No mercy" },
];

const SECRET_LOCKED = '"Whatever you do, do not trust the ..." — the rest is torn away.';
const SECRET_FOUND = '"The seventh door answers to the number you skipped. Count the candles, not the steps."';

export function EscapeVerseLanding() {
  const [hType, setHType] = useState(-1);
  const [hDiff, setHDiff] = useState(-1);
  const [secret, setSecret] = useState(false);

  const rootRef = useRef<HTMLDivElement>(null);
  const fieldRef = useRef<HTMLCanvasElement>(null);
  const depthRef = useRef<HTMLSpanElement>(null);
  const heroSecRef = useRef<HTMLElement>(null);
  const heroTextRef = useRef<HTMLDivElement>(null);
  const scrollHintRef = useRef<HTMLDivElement>(null);
  const hallSecRef = useRef<HTMLElement>(null);
  const hallRef = useRef<HTMLDivElement>(null);
  const corridorRef = useRef<HTMLDivElement>(null);
  const hallCopyRef = useRef<HTMLDivElement>(null);
  const hallLightRef = useRef<HTMLDivElement>(null);
  const leafLRef = useRef<HTMLDivElement>(null);
  const leafRRef = useRef<HTMLDivElement>(null);
  const worldsGlimpseRef = useRef<HTMLDivElement>(null);
  const worldsRevealRef = useRef<HTMLDivElement>(null);
  const worldsTrackRef = useRef<HTMLDivElement>(null);
  const worldsHeaderRef = useRef<HTMLDivElement>(null);
  const worldBarRef = useRef<HTMLDivElement>(null);
  const worldIdxRef = useRef<HTMLSpanElement>(null);
  const pathSecRef = useRef<HTMLElement>(null);
  const pathCanvasRef = useRef<HTMLCanvasElement>(null);
  const ctaSecRef = useRef<HTMLElement>(null);
  const ctaDoorWrapRef = useRef<HTMLDivElement>(null);
  const ctaLightRef = useRef<HTMLDivElement>(null);
  const ctaLeafLRef = useRef<HTMLDivElement>(null);
  const ctaLeafRRef = useRef<HTMLDivElement>(null);
  const ctaLockRef = useRef<HTMLDivElement>(null);
  const secretCountRef = useRef<HTMLSpanElement>(null);
  const ctaHoverRef = useRef<{ set: (v: number) => void } | null>(null);

  useEffect(() => {
    const mouse = { x: 0, y: 0, tx: 0, ty: 0 };
    let ctaHover = 0;
    let ctaEase = 0;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let vw = window.innerWidth;
    let vh = window.innerHeight;

    type Particle = { x: number; y: number; d: number; vx: number; vy: number; s: number; ph: number; dia: boolean };
    let parts: Particle[] = [];
    const stops: [number, number, number][] = [
      [152, 162, 190],
      [122, 228, 240],
      [172, 122, 255],
      [255, 208, 128],
      [126, 176, 255],
    ];

    type PathNode = { t: number; x: number; y: number };
    let nodes: PathNode[] = [];

    function initField() {
      const n = window.innerWidth < 760 ? 70 : 150;
      parts = Array.from({ length: n }, () => ({
        x: Math.random(),
        y: Math.random(),
        d: 0.25 + Math.random() * 0.9,
        vx: (Math.random() - 0.5) * 0.00035,
        vy: -0.00012 - Math.random() * 0.0004,
        s: 0.6 + Math.random() * 2.4,
        ph: Math.random() * 6.28,
        dia: Math.random() > 0.68,
      }));
    }

    function initPath() {
      nodes = Array.from({ length: 35 }, (_, i) => {
        const t = i / 34;
        return { t, x: 0.045 + t * 0.91, y: 0.5 + Math.sin(t * Math.PI * 2.6) * 0.33 };
      });
    }

    function sizeCanvases() {
      const dpr = Math.min(1.6, window.devicePixelRatio || 1);
      [fieldRef.current, pathCanvasRef.current].forEach((c) => {
        if (!c) return;
        const b = c.getBoundingClientRect();
        c.width = Math.max(1, Math.round(b.width * dpr));
        c.height = Math.max(1, Math.round(b.height * dpr));
        c.getContext("2d")?.setTransform(dpr, 0, 0, dpr, 0, 0);
      });
      vw = window.innerWidth;
      vh = window.innerHeight;
    }

    function prog(el: Element | null, offset: number) {
      if (!el) return 0;
      const b = el.getBoundingClientRect();
      const h = window.innerHeight;
      const total = b.height - h * (offset || 1);
      return Math.min(1, Math.max(0, -b.top / (total || 1)));
    }

    function drawField(gp: number) {
      const c = fieldRef.current;
      if (!c) return;
      const ctx = c.getContext("2d");
      if (!ctx) return;
      const w = vw;
      const h = vh;
      ctx.clearRect(0, 0, w, h);
      const seg = Math.min(0.999, Math.max(0, gp)) * (stops.length - 1);
      const i0 = Math.floor(seg);
      const f = seg - i0;
      const a = stops[i0];
      const b = stops[Math.min(stops.length - 1, i0 + 1)];
      const col = a.map((v, k) => Math.round(v + (b[k] - v) * f));
      const rgb = col[0] + "," + col[1] + "," + col[2];
      const fog = Math.max(0, 1 - gp * 2.2);
      if (fog > 0.02) {
        for (let k = 0; k < 3; k++) {
          const cx = w * (0.2 + k * 0.32) + mouse.x * 40 * (k + 1);
          const cy = h * (0.65 - k * 0.14);
          const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, h * 0.6);
          g.addColorStop(0, "rgba(" + rgb + "," + (0.07 * fog).toFixed(3) + ")");
          g.addColorStop(1, "rgba(0,0,0,0)");
          ctx.fillStyle = g;
          ctx.fillRect(0, 0, w, h);
        }
      }
      const tm = performance.now() * 0.001;
      for (const p of parts) {
        if (!reduced) {
          p.x += p.vx;
          p.y += p.vy;
        }
        if (p.y < -0.05) {
          p.y = 1.05;
          p.x = Math.random();
        }
        if (p.x < -0.05) p.x = 1.05;
        if (p.x > 1.05) p.x = -0.05;
        const px = p.x * w + mouse.x * 55 * p.d + Math.sin(tm * 0.5 + p.ph) * 8 * p.d;
        const py = p.y * h + mouse.y * 40 * p.d;
        const tw = 0.4 + 0.6 * (0.5 + 0.5 * Math.sin(tm * 1.4 + p.ph));
        const al = (0.1 + p.d * 0.42) * tw;
        const sz = p.s * (0.5 + p.d);
        ctx.fillStyle = "rgba(" + rgb + "," + al.toFixed(3) + ")";
        if (p.dia) {
          ctx.save();
          ctx.translate(px, py);
          ctx.rotate(tm * 0.3 + p.ph);
          ctx.fillRect(-sz, -sz, sz * 2, sz * 2);
          ctx.restore();
        } else {
          ctx.beginPath();
          ctx.arc(px, py, sz, 0, 6.2832);
          ctx.fill();
        }
        if (p.d > 0.9) {
          ctx.fillStyle = "rgba(" + rgb + "," + (al * 0.18).toFixed(3) + ")";
          ctx.beginPath();
          ctx.arc(px, py, sz * 5, 0, 6.2832);
          ctx.fill();
        }
      }
    }

    function drawPath(p: number) {
      const c = pathCanvasRef.current;
      if (!c) return;
      const b = c.getBoundingClientRect();
      const w = b.width;
      const h = b.height;
      if (!w || !h) return;
      const dpr = Math.min(1.6, window.devicePixelRatio || 1);
      if (Math.abs(c.width - Math.round(w * dpr)) > 2 || Math.abs(c.height - Math.round(h * dpr)) > 2) {
        c.width = Math.round(w * dpr);
        c.height = Math.round(h * dpr);
        c.getContext("2d")?.setTransform(dpr, 0, 0, dpr, 0, 0);
      }
      const ctx = c.getContext("2d");
      if (!ctx) return;
      ctx.clearRect(0, 0, w, h);
      const pt = (n: PathNode) => ({ x: n.x * w + mouse.x * 10, y: n.y * h + mouse.y * 8 });
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = "rgba(200,215,255,0.1)";
      ctx.beginPath();
      nodes.forEach((n, i) => {
        const q = pt(n);
        if (i) ctx.lineTo(q.x, q.y);
        else ctx.moveTo(q.x, q.y);
      });
      ctx.stroke();
      const lit = p * 34;
      ctx.lineWidth = 3;
      ctx.lineCap = "round";
      const grad = ctx.createLinearGradient(0, 0, w, 0);
      grad.addColorStop(0, "rgba(122,228,240,0.95)");
      grad.addColorStop(0.5, "rgba(140,180,255,0.95)");
      grad.addColorStop(1, "rgba(190,130,255,0.95)");
      ctx.strokeStyle = grad;
      ctx.shadowColor = "rgba(130,190,255,0.85)";
      ctx.shadowBlur = 18;
      ctx.beginPath();
      for (let i = 0; i <= Math.floor(lit); i++) {
        const q = pt(nodes[i]);
        if (i) ctx.lineTo(q.x, q.y);
        else ctx.moveTo(q.x, q.y);
      }
      const fi = Math.floor(lit);
      const fr = lit - fi;
      if (fi < 34) {
        const A = pt(nodes[fi]);
        const B = pt(nodes[fi + 1]);
        ctx.lineTo(A.x + (B.x - A.x) * fr, A.y + (B.y - A.y) * fr);
      }
      ctx.stroke();
      ctx.shadowBlur = 0;
      const tm = performance.now() * 0.001;
      nodes.forEach((n, i) => {
        const q = pt(n);
        const on = i <= lit;
        const pulse = on ? 0.7 + 0.3 * Math.sin(tm * 2.2 + i * 0.5) : 1;
        ctx.beginPath();
        ctx.arc(q.x, q.y, on ? 5.2 * pulse : 3, 0, 6.2832);
        ctx.fillStyle = on ? "rgba(240,250,255," + (0.85 * pulse).toFixed(2) + ")" : "rgba(180,200,235,0.22)";
        if (on) {
          ctx.shadowColor = "rgba(150,210,255,0.9)";
          ctx.shadowBlur = 16;
        }
        ctx.fill();
        ctx.shadowBlur = 0;
        if (on && i % 5 === 0) {
          ctx.beginPath();
          ctx.arc(q.x, q.y, 12 + 4 * Math.sin(tm * 1.6 + i), 0, 6.2832);
          ctx.strokeStyle = "rgba(150,210,255,0.2)";
          ctx.lineWidth = 1;
          ctx.stroke();
          ctx.lineWidth = 3;
        }
      });
      for (let k = 0; k < 3; k++) {
        const tt = ((tm * 0.22 + k / 3) % 1) * Math.min(1, p + 0.02) * 34;
        const j = Math.floor(tt);
        const fr2 = tt - j;
        if (j >= 34) continue;
        const A = pt(nodes[j]);
        const B = pt(nodes[j + 1]);
        const x = A.x + (B.x - A.x) * fr2;
        const y = A.y + (B.y - A.y) * fr2;
        const g = ctx.createRadialGradient(x, y, 0, x, y, 26);
        g.addColorStop(0, "rgba(255,255,255,0.9)");
        g.addColorStop(0.3, "rgba(150,215,255,0.45)");
        g.addColorStop(1, "rgba(150,215,255,0)");
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(x, y, 26, 0, 6.2832);
        ctx.fill();
      }
      const label = Math.min(35, Math.round(lit + 1));
      ctx.font = '500 12px "IBM Plex Mono", monospace';
      ctx.fillStyle = "rgba(236,235,240,0.5)";
      ctx.fillText(("0" + label).slice(-2) + " / 35 unlocked", 16, h - 12);
    }

    // Queried once, not every frame — re-scanning the whole document 60x/sec
    // for [data-depth] elements was pure wasted DOM traversal on every tick.
    const depthEls = rootRef.current
      ? Array.from(rootRef.current.querySelectorAll<HTMLElement>("[data-depth]")).map((el) => ({
          el,
          d: parseFloat(el.getAttribute("data-depth") || "0") || 0,
        }))
      : [];

    let raf = 0;
    function tick() {
      const m = mouse;
      m.x += (m.tx - m.x) * 0.055;
      m.y += (m.ty - m.y) * 0.055;
      const doc = document.documentElement;
      const gp = Math.min(1, Math.max(0, window.scrollY / Math.max(1, doc.scrollHeight - window.innerHeight)));

      for (const { el, d } of depthEls) {
        el.style.transform = "translate3d(" + (-m.x * 46 * d).toFixed(2) + "px," + (-m.y * 34 * d).toFixed(2) + "px,0)";
      }

      const hp = prog(heroSecRef.current, 1);
      const ht = heroTextRef.current;
      const sh = scrollHintRef.current;
      if (ht) {
        ht.style.transform = "translate3d(" + (-m.x * 14).toFixed(1) + "px," + (-hp * 140 - m.y * 10).toFixed(1) + "px,0)";
        ht.style.opacity = Math.max(0, 1 - hp * 2).toFixed(3);
      }
      if (sh) sh.style.opacity = Math.max(0, 1 - hp * 4).toFixed(3);

      // Hallway (door) and Worlds (slider) used to be two separate sections
      // with two separate sticky viewports — the door would finish opening,
      // its sticky region would run out, and the page would just continue a
      // normal vertical scroll onto a visually disconnected next section.
      // They're now ONE merged section/sticky viewport (see the JSX below),
      // driven by a single `overall` progress rescaled into two contiguous
      // phases: `lp` (0-1 across the door-approach portion) and `wp` (0-1
      // across the remaining portion, reused unchanged from the old
      // standalone Worlds section's own horizontal-scroll math). Because
      // it's the same DOM subtree the whole time, there's no seam left to
      // cross — the slider is framed and revealed *inside* the open door,
      // and continued scrolling both finishes that reveal and then cycles
      // through the 7 worlds, all in one continuous motion.
      const DOOR_FRAC = 460 / 1100;
      const overall = prog(hallSecRef.current, 1);
      const lp = Math.min(1, overall / DOOR_FRAC);
      // `open` = the door swinging apart; `entry` = the camera continuing
      // through the now-open threshold, during which the Worlds slider
      // (rendered inside the door, see worldsRevealRef) fades in and its
      // clip-path expands from roughly the door's silhouette to fullscreen.
      const open = Math.min(1, Math.max(0, (lp - 0.42) / 0.22));
      const entry = Math.min(1, Math.max(0, (lp - 0.64) / 0.36));
      const hall = hallRef.current;
      if (hall) {
        // Dolly extended (2050 -> 2900) so the camera visibly passes the
        // door plane (at Z -2300) instead of stopping right at it; the
        // rotateY drift settles toward 0 as `entry` progresses ("camera
        // slightly slows, settles" beyond the threshold).
        const rot = -9 + lp * 15 * (1 - entry * 0.8) + m.x * 3;
        hall.style.transform = "translateZ(" + (lp * 2900).toFixed(0) + "px) rotateY(" + rot.toFixed(2) + "deg) rotateX(" + (-m.y * 2.2).toFixed(2) + "deg)";
      }
      if (leafLRef.current) leafLRef.current.style.transform = "rotateY(" + (-open * 88).toFixed(1) + "deg)";
      if (leafRRef.current) leafRRef.current.style.transform = "rotateY(" + (open * 88).toFixed(1) + "deg)";
      // Flares as the door finishes opening, then tapers into the dim
      // ambient glow of the world beyond (replaced by worldsGlimpseRef).
      if (hallLightRef.current) hallLightRef.current.style.opacity = (open * 0.95 * (1 - entry * 0.85)).toFixed(3);
      // The corridor/door (still fully opaque) and the arriving world used
      // to overlap for a long stretch of `entry` — the world faded in well
      // before the corridor had faded out, so the door leaves and side wall
      // panels (angled, close to camera) visually sliced across the
      // now-readable text/image, looking like a collision rather than a
      // reveal. CONTENT_START anchors a single shared crossfade: nothing
      // arrives before it (the corridor gets a clean, uncontested beat
      // fully open first), and from CONTENT_START to entry=1 the corridor
      // fades out at the exact same rate the world fades in, so the two
      // are never both near full opacity at once.
      const CONTENT_START = 0.45;
      const crossfade = Math.min(1, Math.max(0, (entry - CONTENT_START) / (1 - CONTENT_START)));
      if (corridorRef.current) {
        const corridorFade = 1 - crossfade;
        corridorRef.current.style.opacity = corridorFade.toFixed(3);
        corridorRef.current.style.visibility = corridorFade < 0.01 ? "hidden" : "visible";
      }
      if (hallCopyRef.current) {
        const c = hallCopyRef.current;
        // Must be fully gone before the world reveal (which starts at
        // entry=0, i.e. lp=0.64) becomes visible at all — otherwise "Enter
        // EscapeVerse" and the arriving world's title compete on screen at
        // the same time, reading as a cluttered double-heading rather than
        // one thing cleanly replacing the other.
        c.style.opacity = (Math.min(1, lp * 5) * Math.max(0, 1 - Math.max(0, lp - 0.5) / 0.12)).toFixed(3);
        c.style.transform = "translate3d(0," + (-lp * 60).toFixed(1) + "px,0)";
      }
      if (worldsGlimpseRef.current) worldsGlimpseRef.current.style.opacity = entry.toFixed(3);

      const wp = Math.min(1, Math.max(0, (overall - DOOR_FRAC) / (1 - DOOR_FRAC)));
      const track = worldsTrackRef.current;
      if (worldsRevealRef.current) {
        const wr = worldsRevealRef.current;
        // Shares `crossfade` (0 until CONTENT_START, then ramping to 1) with
        // the corridor fade-out above, so the world only ever becomes
        // visible in lockstep with the corridor becoming less visible —
        // eased so a user who stops scrolling partway through still sees
        // something that already reads as "arrived", not half-formed.
        const revealEase = Math.pow(crossfade, 0.6);
        wr.style.opacity = revealEase.toFixed(3);
        // A rectangular clip roughly matching the door's opening at entry=0,
        // expanding out to the full viewport (inset(0)) by entry=1 — the
        // "seen through the door, then the door frame falls away" illusion.
        // Once wp starts moving (immediately after entry completes) the
        // clip is already fully open, so nothing clips the horizontal
        // world-to-world cycling that follows.
        const insetTB = (1 - revealEase) * 24;
        const insetLR = (1 - revealEase) * 30;
        wr.style.clipPath = "inset(" + insetTB.toFixed(2) + "% " + insetLR.toFixed(2) + "% " + insetTB.toFixed(2) + "% " + insetLR.toFixed(2) + "%)";
      }
      // The heading/progress-bar used to render at full opacity from the
      // very first frame of this section — everything appeared at once the
      // instant the hallway's sticky region handed off. Fading it in over
      // the section's own first sliver of scroll keeps "environment before
      // UI" true here too, not just during the hallway's entry phase.
      if (worldsHeaderRef.current) worldsHeaderRef.current.style.opacity = Math.min(1, wp / 0.06).toFixed(3);
      if (track) {
        track.style.transform = "translate3d(" + (-wp * 600).toFixed(3) + "vw,0,0)";
        const idx = Math.min(6, Math.floor(wp * 6.999));
        const bar = worldBarRef.current;
        const lab = worldIdxRef.current;
        if (bar) bar.style.width = (14 + wp * 86).toFixed(2) + "%";
        if (lab) {
          const s = "0" + (idx + 1) + " / 07";
          if (lab.textContent !== s) lab.textContent = s;
        }
        const panels = track.children;
        for (let i = 0; i < panels.length; i++) {
          const local = wp * 6 - i;
          panels[i].querySelectorAll<HTMLElement>("[data-wl]").forEach((el) => {
            const f = parseFloat(el.getAttribute("data-wl") || "1") || 1;
            el.style.transform = "translate3d(" + (-local * 22 * f - m.x * 18 * f).toFixed(2) + "vw," + (-m.y * 12 * f).toFixed(2) + "px,0)";
          });
          const near = Math.max(0, 1 - Math.abs(local) * 1.15);
          // World 1's "settle in" beat now lives entirely in the door
          // reveal above (worldsRevealRef's eased fade-in) — stacking a
          // second, separate fade here on top of that just doubled how
          // long World 1 looked dim/half-formed for no visual benefit.
          (panels[i] as HTMLElement).style.opacity = (0.12 + near * 0.88).toFixed(3);
        }
      }

      const pp = prog(pathSecRef.current, 1);
      drawPath(Math.min(1, pp * 1.15));

      const cp = prog(ctaSecRef.current, 1);
      ctaEase += (ctaHover - ctaEase) * 0.07;
      const dw = ctaDoorWrapRef.current;
      const total = Math.min(1, Math.max(0, cp * 1.3)) * 0.42 + ctaEase * 0.58;
      if (dw) {
        dw.style.transform =
          "translate3d(" + (-m.x * 22).toFixed(1) + "px," + (-m.y * 16).toFixed(1) + "px," + (cp * 180).toFixed(0) + "px) rotateY(" + (m.x * 2.4).toFixed(2) + "deg)";
      }
      if (ctaLeafLRef.current) ctaLeafLRef.current.style.transform = "rotateY(" + (-total * 62).toFixed(2) + "deg)";
      if (ctaLeafRRef.current) ctaLeafRRef.current.style.transform = "rotateY(" + (total * 62).toFixed(2) + "deg)";
      if (ctaLightRef.current) ctaLightRef.current.style.opacity = (total * 0.9).toFixed(3);
      if (ctaLockRef.current) {
        const l = ctaLockRef.current;
        const u = Math.min(1, Math.max(0, cp * 2.4));
        l.style.opacity = (1 - u).toFixed(3);
        l.style.transform = "translate(-50%,-50%) rotate(" + (45 + u * 90).toFixed(1) + "deg) scale(" + (1 - u * 0.4).toFixed(3) + ")";
      }

      const dep = depthRef.current;
      if (dep) {
        const s = "Depth " + ("00" + Math.round(gp * 740)).slice(-3) + "m";
        if (dep.textContent !== s) dep.textContent = s;
      }

      drawField(gp);
      raf = requestAnimationFrame(tick);
    }

    const onMove = (e: MouseEvent) => {
      mouse.tx = (e.clientX / window.innerWidth) * 2 - 1;
      mouse.ty = (e.clientY / window.innerHeight) * 2 - 1;
    };
    window.addEventListener("mousemove", onMove, { passive: true });
    const onResize = () => sizeCanvases();
    window.addEventListener("resize", onResize);

    initField();
    initPath();
    sizeCanvases();
    raf = requestAnimationFrame(tick);

    // Exposed so the CTA hover handlers below (plain closures, not part of
    // this effect) can nudge the same ctaHover value the rAF loop reads.
    ctaHoverRef.current = {
      set: (v: number) => {
        ctaHover = v;
      },
    };

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("resize", onResize);
    };
  }, []);

  const onCta = () => ctaHoverRef.current?.set(1);
  const offCta = () => ctaHoverRef.current?.set(0);

  function onMagnet(e: React.MouseEvent<HTMLElement>) {
    const el = e.currentTarget;
    const b = el.getBoundingClientRect();
    el.style.setProperty(
      "transform",
      "translate3d(" + ((e.clientX - b.left - b.width / 2) * 0.14).toFixed(2) + "px," + ((e.clientY - b.top - b.height / 2) * 0.2).toFixed(2) + "px,0)",
    );
  }
  function offMagnet(e: React.MouseEvent<HTMLElement>) {
    e.currentTarget.style.setProperty("transform", "translate3d(0,0,0)");
  }

  const t = (i: number) => (hType === i ? 1 : 0.28);
  const d = (i: number) => (hDiff === i ? 1 : 0.34);

  return (
    <div
      ref={rootRef}
      className={`${sora.variable} ${plexMono.variable}`}
      style={{ position: "relative", background: "#090909", color: "#ECEBF0", fontFamily: "var(--font-sora), system-ui, sans-serif", overflowX: "clip" }}
    >
      <style>{`
        .ev-hero-cta:hover { box-shadow: 0 0 0 1px rgba(255,255,255,.4) inset, 0 22px 80px oklch(0.7 0.2 250 / 0.75) !important; }
        .ev-hero-trailer:hover { background: rgba(255,255,255,.08) !important; border-color: oklch(0.8 0.15 195 / 0.55) !important; }
        .ev-type-card:hover { transform: translateY(-8px) !important; border-color: var(--ev-type-hover) !important; }
        .ev-diff-outer:hover { transform: translateY(-14px) !important; }
        .ev-diff-inner:hover { transform: translateX(-50%) scale(1.04) !important; box-shadow: var(--ev-diff-hover-shadow) !important; }
        .ev-final-cta:hover { box-shadow: 0 26px 130px rgba(255,255,255,.55) !important; }
        .ev-secret-card:hover { transform: rotate(0deg) translateY(-6px) !important; border-color: oklch(0.85 0.13 85 / 0.4) !important; }

        /* The original design has no mobile breakpoints at all — it assumes
           a wide viewport (the fixed 46%/auto hero split, for example, only
           leaves ~170px for a title whose font floor is 64px on a 375px
           phone, clipping it). These overrides are additions, not part of
           the source design, needed to keep it legible on real phones. */
        @media (max-width: 760px) {
          .ev-nav { padding: 14px 18px !important; background: rgba(9,9,9,.55); backdrop-filter: blur(10px); mix-blend-mode: normal !important; }
          .ev-nav-stats { gap: 12px !important; font-size: 9px !important; }
          .ev-hero-text { padding: 0 6vw !important; }
          .ev-hero-title { font-size: clamp(40px, 13vw, 64px) !important; }
          .ev-world-article { padding: 0 6vw !important; flex-direction: column !important; justify-content: center !important; gap: 22px !important; overflow-y: auto !important; }
          .ev-world-content { width: 100% !important; max-width: 100% !important; min-width: 0 !important; }
          .ev-world-content h3 { font-size: clamp(28px, 9.5vw, 56px) !important; word-break: break-word !important; }
          .ev-world-image { flex-basis: auto !important; width: 100% !important; max-width: 340px !important; align-self: center !important; }
          .ev-world-content p { font-size: 14px !important; margin-top: 14px !important; max-width: 100% !important; }
          .ev-type-row { justify-content: flex-start !important; overflow-x: auto !important; -webkit-overflow-scrolling: touch; scrollbar-width: none; }
          .ev-type-row::-webkit-scrollbar { display: none; }
          .ev-type-card { flex: 0 0 150px !important; max-width: 150px !important; }
        }
      `}</style>

      {/* Fixed, not absolute — this ambient particle field is meant to be a
          constant viewport-sized backdrop. Absolute+inset:0 inside the page's
          outer wrapper (which spans every section) stretched its drawing
          buffer to the full scroll height instead of just the viewport,
          making every frame composite a canvas dozens of times larger than
          intended — the actual cause of both the scroll jank and the
          glitchy/corrupted look on real GPU-accelerated browsers. */}
      <canvas ref={fieldRef} style={{ position: "fixed", inset: 0, width: "100%", height: "100%", zIndex: 0, pointerEvents: "none" }} />
      <div
        style={{
          position: "absolute",
          inset: 0,
          zIndex: 1,
          pointerEvents: "none",
          background: "radial-gradient(120% 80% at 50% 40%, rgba(9,9,9,0) 40%, rgba(9,9,9,0.75) 100%)",
        }}
      />
      <div
        style={{
          position: "absolute",
          inset: 0,
          zIndex: 40,
          pointerEvents: "none",
          opacity: 0.06,
          backgroundImage: "repeating-linear-gradient(0deg, rgba(255,255,255,.5) 0 1px, rgba(0,0,0,0) 1px 3px)",
        }}
      />

      {/* Nav */}
      <div
        className="ev-nav"
        style={{
          position: "fixed",
          top: 0,
          left: 0,
          right: 0,
          zIndex: 50,
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          padding: "22px 40px",
          fontFamily: "var(--font-plex-mono), monospace",
          fontSize: 11,
          letterSpacing: ".24em",
          textTransform: "uppercase",
          color: "rgba(236,235,240,.62)",
          mixBlendMode: "screen",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <div style={{ width: 9, height: 9, transform: "rotate(45deg)", background: "oklch(0.8 0.15 195)", boxShadow: "0 0 14px oklch(0.8 0.15 195)" }} />
          <span style={{ color: "#ECEBF0" }}>EscapeVerse</span>
        </div>
        <div className="ev-nav-stats" style={{ display: "flex", gap: 26, alignItems: "center" }}>
          <span>07 Worlds</span>
          <span>35 Tasks</span>
          <span ref={depthRef} style={{ color: "oklch(0.8 0.15 195)" }}>
            Depth 000m
          </span>
        </div>
      </div>

      {/* Hero */}
      <section ref={heroSecRef} style={{ position: "relative", zIndex: 2, height: "230vh" }}>
        <div className="ev-hero-row" style={{ position: "sticky", top: 0, height: "100vh", overflow: "hidden", display: "flex", alignItems: "center", justifyContent: "center" }}>
          <div
            data-depth="0.18"
            style={{
              position: "absolute",
              left: "-6%",
              top: "8%",
              width: "52vw",
              height: "52vw",
              borderRadius: "50%",
              background: "radial-gradient(circle at 50% 50%, oklch(0.45 0.19 300 / 0.5), rgba(9,9,9,0) 68%)",
              filter: "blur(24px)",
              animation: "ev-drift 18s ease-in-out infinite",
            }}
          />
          <div
            data-depth="0.3"
            style={{
              position: "absolute",
              right: "-10%",
              bottom: "-14%",
              width: "56vw",
              height: "56vw",
              borderRadius: "50%",
              background: "radial-gradient(circle at 50% 50%, oklch(0.5 0.18 245 / 0.45), rgba(9,9,9,0) 66%)",
              filter: "blur(30px)",
              animation: "ev-drift 24s ease-in-out infinite reverse",
            }}
          />
          <div
            data-depth="0.09"
            style={{
              position: "absolute",
              inset: 0,
              backgroundImage:
                "linear-gradient(rgba(140,170,255,.06) 1px, rgba(0,0,0,0) 1px),linear-gradient(90deg, rgba(140,170,255,.06) 1px, rgba(0,0,0,0) 1px)",
              backgroundSize: "88px 88px",
              maskImage: "radial-gradient(70% 60% at 50% 55%, #000 10%, transparent 75%)",
            }}
          />

          <div ref={heroTextRef} className="ev-hero-text" data-depth="0.05" style={{ position: "relative", zIndex: 3, width: "100%", maxWidth: 1100, margin: "0 auto", padding: "0 6vw", textAlign: "center" }}>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: 14,
                fontFamily: "var(--font-plex-mono), monospace",
                fontSize: 11,
                letterSpacing: ".3em",
                textTransform: "uppercase",
                color: "oklch(0.8 0.15 195)",
                marginBottom: 26,
              }}
            >
              <span style={{ width: 44, height: 1, background: "linear-gradient(90deg, rgba(9,9,9,0), oklch(0.8 0.15 195))" }} />
              <span>Chapter 00 — The Threshold</span>
              <span style={{ width: 44, height: 1, background: "linear-gradient(90deg, oklch(0.8 0.15 195), rgba(9,9,9,0))" }} />
            </div>
            <h1
              className="ev-hero-title"
              style={{
                margin: "0 auto",
                width: "fit-content",
                maxWidth: "100%",
                fontSize: "clamp(64px,8.4vw,148px)",
                lineHeight: 0.88,
                fontWeight: 800,
                letterSpacing: "-0.045em",
                textWrap: "balance",
                background: "linear-gradient(112deg, #FFFFFF 8%, oklch(0.86 0.09 250) 42%, oklch(0.72 0.19 300) 96%)",
                WebkitBackgroundClip: "text",
                backgroundClip: "text",
                color: "transparent",
                filter: "drop-shadow(0 0 46px oklch(0.5 0.2 290 / 0.45))",
              }}
            >
              EscapeVerse
            </h1>
            <div style={{ margin: "34px 0 0", display: "flex", flexDirection: "column", gap: 6, fontSize: "clamp(17px,1.5vw,23px)", fontWeight: 200, color: "rgba(236,235,240,.8)", lineHeight: 1.35 }}>
              <span>7 Escape Room Worlds</span>
              <span>35 Mind-Bending Challenges</span>
              <span style={{ color: "#ECEBF0", fontWeight: 600 }}>One Journey.</span>
            </div>
            <div style={{ marginTop: 46, display: "flex", alignItems: "center", justifyContent: "center", gap: 18, flexWrap: "wrap" }}>
              <Link
                href="/levels"
                className="ev-hero-cta"
                onMouseMove={onMagnet}
                onMouseLeave={offMagnet}
                style={{
                  position: "relative",
                  overflow: "hidden",
                  border: 0,
                  cursor: "pointer",
                  padding: "19px 40px",
                  borderRadius: 999,
                  fontFamily: "var(--font-sora), sans-serif",
                  fontSize: 15,
                  fontWeight: 600,
                  letterSpacing: ".01em",
                  color: "#07060B",
                  background: "linear-gradient(100deg, oklch(0.88 0.14 195), oklch(0.8 0.13 250) 55%, oklch(0.78 0.16 300))",
                  boxShadow: "0 0 0 1px rgba(255,255,255,.22) inset, 0 18px 60px oklch(0.6 0.18 250 / 0.5)",
                  transition: "box-shadow .4s ease, transform .12s ease",
                  display: "inline-flex",
                }}
              >
                Start Escaping
                <span
                  style={{
                    position: "absolute",
                    top: 0,
                    bottom: 0,
                    left: 0,
                    width: "34%",
                    background: "linear-gradient(90deg, rgba(255,255,255,0), rgba(255,255,255,.55), rgba(255,255,255,0))",
                    animation: "ev-sweep 3.6s ease-in-out infinite",
                    pointerEvents: "none",
                  }}
                />
              </Link>
              <button
                type="button"
                className="ev-hero-trailer"
                onMouseMove={onMagnet}
                onMouseLeave={offMagnet}
                onClick={() => {
                  // The Worlds slider now lives inside the same merged
                  // hallway/door section (no separate section to scroll
                  // into) — jump to the point in its scroll range where the
                  // door-reveal has just finished and World 1 is fully
                  // visible, rather than to the top of the door corridor.
                  const el = hallSecRef.current;
                  if (!el) return;
                  const rect = el.getBoundingClientRect();
                  const top = rect.top + window.scrollY;
                  const doorFrac = 460 / 1100;
                  window.scrollTo({ top: top + doorFrac * rect.height + 2, behavior: "smooth" });
                }}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 13,
                  cursor: "pointer",
                  padding: "18px 32px",
                  borderRadius: 999,
                  fontFamily: "var(--font-sora), sans-serif",
                  fontSize: 15,
                  fontWeight: 500,
                  color: "rgba(236,235,240,.9)",
                  background: "rgba(255,255,255,.035)",
                  border: "1px solid rgba(255,255,255,.14)",
                  backdropFilter: "blur(14px)",
                  transition: "background .35s ease, border-color .35s ease",
                }}
              >
                <span style={{ width: 7, height: 9, clipPath: "polygon(0 0,100% 50%,0 100%)", background: "oklch(0.85 0.15 195)", transform: "rotate(90deg)" }} />
                See the Worlds
              </button>
            </div>
          </div>

          <div ref={scrollHintRef} style={{ position: "absolute", left: "6vw", bottom: 38, display: "flex", alignItems: "center", gap: 12, fontFamily: "var(--font-plex-mono), monospace", fontSize: 10, letterSpacing: ".28em", textTransform: "uppercase", color: "rgba(236,235,240,.4)" }}>
            <span style={{ width: 1, height: 42, background: "linear-gradient(180deg, oklch(0.8 0.15 195), rgba(9,9,9,0))" }} />
            Scroll to descend
          </div>
        </div>
      </section>

      {/* Hallway */}
      <section ref={hallSecRef} style={{ position: "relative", zIndex: 3, height: "1100vh", marginTop: "-100vh" }}>
        <div style={{ position: "sticky", top: 0, height: "100vh", overflow: "hidden", perspective: "1100px", perspectiveOrigin: "50% 48%" }}>
          <div ref={hallRef} style={{ position: "absolute", inset: 0, transformStyle: "preserve-3d", willChange: "transform" }}>
          {/* Corridor walls, side panels and the door itself — grouped so
              they can fade out together once `entry` completes. The door
              leaves stop exactly at rotateY(±88deg), not a full 90deg, so
              they never quite go edge-on-invisible; left alone they'd hang
              around forever as a thin glowing vertical sliver behind the
              fully-revealed world (the leftover "line down the middle").
              Fading the whole corridor/door group out here removes it once
              its job (framing the reveal) is done. */}
          <div ref={corridorRef} style={{ position: "absolute", inset: 0, transformStyle: "preserve-3d" }}>
            <div style={{ position: "absolute", left: "50%", top: "50%", width: 1400, height: 760, transform: "translate3d(-50%,-50%,-2600px)", background: "radial-gradient(60% 60% at 50% 50%, oklch(0.55 0.16 250 / 0.35), rgba(9,9,9,0) 70%)" }} />
            <div
              style={{
                position: "absolute",
                left: "50%",
                top: "50%",
                width: 2600,
                height: 660,
                transform: "translate3d(-50%,-50%,-1300px) rotateX(90deg)",
                background: "linear-gradient(90deg, rgba(9,9,9,1), oklch(0.3 0.1 260 / 0.5), rgba(9,9,9,1))",
                backgroundImage: "repeating-linear-gradient(90deg, rgba(150,190,255,.12) 0 1px, rgba(0,0,0,0) 1px 90px)",
              }}
            />

            <div style={{ position: "absolute", left: "50%", top: "50%", transformStyle: "preserve-3d", transform: "translate3d(-50%,-50%,0)" }}>
              <div style={{ position: "absolute", transform: "translate3d(-560px,-160px,-380px) rotateY(74deg)", width: 300, height: 420, border: "1px solid oklch(0.75 0.16 300 / 0.4)", background: "linear-gradient(180deg, oklch(0.28 0.12 300 / 0.5), rgba(9,9,9,.9))", boxShadow: "0 0 60px oklch(0.5 0.2 300 / 0.35) inset" }} />
              <div style={{ position: "absolute", transform: "translate3d(260px,-160px,-380px) rotateY(-74deg)", width: 300, height: 420, border: "1px solid oklch(0.78 0.14 195 / 0.4)", background: "linear-gradient(180deg, oklch(0.3 0.1 195 / 0.45), rgba(9,9,9,.9))", boxShadow: "0 0 60px oklch(0.55 0.15 195 / 0.3) inset" }} />
              <div style={{ position: "absolute", transform: "translate3d(-520px,-150px,-1000px) rotateY(74deg)", width: 280, height: 400, border: "1px solid oklch(0.7 0.15 250 / 0.38)", background: "linear-gradient(180deg, oklch(0.28 0.1 250 / 0.45), rgba(9,9,9,.9))" }} />
              <div style={{ position: "absolute", transform: "translate3d(240px,-150px,-1000px) rotateY(-74deg)", width: 280, height: 400, border: "1px solid oklch(0.68 0.14 165 / 0.38)", background: "linear-gradient(180deg, oklch(0.3 0.1 165 / 0.42), rgba(9,9,9,.9))" }} />
              <div style={{ position: "absolute", transform: "translate3d(-480px,-140px,-1620px) rotateY(74deg)", width: 260, height: 380, border: "1px solid rgba(200,215,255,.24)", background: "linear-gradient(180deg, rgba(70,80,120,.3), rgba(9,9,9,.9))" }} />
              <div style={{ position: "absolute", transform: "translate3d(220px,-140px,-1620px) rotateY(-74deg)", width: 260, height: 380, border: "1px solid rgba(200,215,255,.24)", background: "linear-gradient(180deg, rgba(70,80,120,.3), rgba(9,9,9,.9))" }} />

              <div style={{ position: "absolute", transform: "translate3d(-330px,-260px,-2300px)", width: 660, height: 520, transformStyle: "preserve-3d" }}>
                <div ref={hallLightRef} style={{ position: "absolute", inset: "-40%", background: "radial-gradient(50% 50% at 50% 50%, rgba(240,250,255,.95), oklch(0.8 0.14 195 / 0.5) 34%, rgba(9,9,9,0) 72%)", opacity: 0 }} />
                <div ref={leafLRef} style={{ position: "absolute", left: 0, top: 0, width: "50%", height: "100%", transformOrigin: "left center", background: "linear-gradient(100deg, #101018, #06060A)", border: "1px solid oklch(0.75 0.16 300 / 0.45)", boxShadow: "0 0 80px oklch(0.5 0.2 300 / 0.4)" }} />
                <div ref={leafRRef} style={{ position: "absolute", right: 0, top: 0, width: "50%", height: "100%", transformOrigin: "right center", background: "linear-gradient(260deg, #101018, #06060A)", border: "1px solid oklch(0.75 0.14 195 / 0.45)", boxShadow: "0 0 80px oklch(0.5 0.16 195 / 0.35)" }} />
              </div>
            </div>
          </div>

          <div style={{ position: "absolute", left: "50%", top: "50%", transformStyle: "preserve-3d", transform: "translate3d(-50%,-50%,0)" }}>
              {/* The world beyond the door — deep in the same 3D scene as
                  the door itself, so it moves with the exact same camera
                  dolly. Opacity is driven by `entry` (the camera continuing
                  through the threshold), fading in fog/islands/a path/
                  particles before any text, per the requested sequence. */}
              <div ref={worldsGlimpseRef} style={{ position: "absolute", transform: "translate3d(0,-40px,-2950px)", width: 1600, height: 900, transformStyle: "preserve-3d", opacity: 0, pointerEvents: "none" }}>
                <div style={{ position: "absolute", left: "50%", top: "50%", width: 1400, height: 900, transform: "translate3d(-50%,-50%,0)", background: "radial-gradient(55% 55% at 50% 55%, oklch(0.4 0.14 250 / 0.55), rgba(9,9,9,0) 70%)", filter: "blur(30px)" }} />
                <div style={{ position: "absolute", left: "22%", top: "38%", width: 220, height: 90, clipPath: "polygon(10% 30%,40% 0,90% 22%,100% 60%,70% 100%,20% 86%)", background: "linear-gradient(160deg, oklch(0.5 0.14 300 / 0.55), oklch(0.3 0.1 300 / 0.2))", animation: "ev-drift 14s ease-in-out infinite" }} />
                <div style={{ position: "absolute", right: "20%", top: "48%", width: 170, height: 74, clipPath: "polygon(8% 26%,46% 0,92% 30%,100% 66%,64% 100%,14% 82%)", background: "linear-gradient(160deg, oklch(0.55 0.14 195 / 0.5), oklch(0.32 0.1 195 / 0.18))", animation: "ev-drift 18s ease-in-out infinite reverse" }} />
                <div style={{ position: "absolute", left: "44%", top: "30%", width: 120, height: 52, clipPath: "polygon(10% 30%,40% 0,90% 22%,100% 60%,70% 100%,20% 86%)", background: "linear-gradient(160deg, oklch(0.5 0.16 85 / 0.4), oklch(0.32 0.1 85 / 0.14))", animation: "ev-drift 22s ease-in-out infinite" }} />
                <div style={{ position: "absolute", left: "50%", top: "58%", width: 3, height: 340, transform: "translateX(-50%) rotate(4deg)", background: "linear-gradient(180deg, oklch(0.85 0.15 195 / 0.85), oklch(0.7 0.16 300 / 0.15))", boxShadow: "0 0 24px oklch(0.8 0.15 220 / 0.6)" }} />
                {[
                  { l: "30%", t: "40%", d: "9s" }, { l: "62%", t: "50%", d: "12s" }, { l: "46%", t: "62%", d: "7s" },
                  { l: "70%", t: "38%", d: "15s" }, { l: "36%", t: "70%", d: "10s" },
                ].map((p, i) => (
                  <span key={i} style={{ position: "absolute", left: p.l, top: p.t, width: 5, height: 5, borderRadius: "50%", background: "rgba(220,235,255,.8)", boxShadow: "0 0 10px rgba(200,225,255,.8)", animation: "ev-drift " + p.d + " ease-in-out infinite" + (i % 2 ? " reverse" : "") }} />
                ))}
              </div>
            </div>
          </div>

          <div ref={hallCopyRef} style={{ position: "absolute", left: 0, right: 0, bottom: "12vh", zIndex: 5, textAlign: "center", padding: "0 8vw" }}>
            <div style={{ fontFamily: "var(--font-plex-mono), monospace", fontSize: 11, letterSpacing: ".32em", textTransform: "uppercase", color: "oklch(0.8 0.15 195)", marginBottom: 18 }}>Chapter 01</div>
            <h2 style={{ margin: 0, fontSize: "clamp(38px,5.4vw,86px)", fontWeight: 800, letterSpacing: "-0.04em", lineHeight: 0.95, color: "#ECEBF0", textShadow: "0 0 60px rgba(120,150,255,.35)" }}>Enter EscapeVerse</h2>
            <p style={{ margin: "20px auto 0", maxWidth: 520, fontSize: 16, fontWeight: 200, lineHeight: 1.6, color: "rgba(236,235,240,.62)" }}>
              Seven doors. One corridor. The one at the end was never locked — it was waiting.
            </p>
          </div>

          {/* The Worlds slider itself, framed inside the door opening and
              revealed by a clip-path that expands from roughly the door's
              silhouette out to the full viewport as `entry` progresses — so
              the slider is the thing you see appear "through" the door,
              not a separate section the page scrolls down into. Once fully
              expanded, `wp` (derived from the same unified scroll range,
              picking up right where `entry` left off) takes over exactly
              like the old standalone Worlds section did. */}
          <div ref={worldsRevealRef} id="worlds" style={{ position: "absolute", inset: 0, zIndex: 4, opacity: 0, willChange: "clip-path, opacity" }}>
          <div ref={worldsHeaderRef} style={{ opacity: 0 }}>
            <div style={{ position: "absolute", top: "16vh", left: "6vw", right: "6vw", zIndex: 6, display: "flex", alignItems: "flex-end", justifyContent: "space-between", fontFamily: "var(--font-plex-mono), monospace", fontSize: 11, letterSpacing: ".3em", textTransform: "uppercase", color: "rgba(236,235,240,.5)" }}>
              <span>7 Escape Room Worlds</span>
              <span ref={worldIdxRef} style={{ color: "oklch(0.85 0.15 195)" }}>
                01 / 07
              </span>
            </div>
            <div style={{ position: "absolute", top: "calc(16vh + 26px)", left: "6vw", right: "6vw", height: 1, background: "rgba(255,255,255,.1)", zIndex: 6 }}>
              <div ref={worldBarRef} style={{ height: 1, width: "14%", background: "linear-gradient(90deg, oklch(0.8 0.15 195), oklch(0.72 0.18 300))", boxShadow: "0 0 12px oklch(0.7 0.16 250)" }} />
            </div>
          </div>

          <div ref={worldsTrackRef} style={{ position: "absolute", top: 0, left: 0, height: "100%", display: "flex", willChange: "transform" }}>
            <article className="ev-world-article" style={{ position: "relative", flex: "0 0 100vw", height: "100%", display: "flex", alignItems: "center", justifyContent: "space-between", gap: "4vw", padding: "0 8vw", overflow: "hidden", background: "radial-gradient(80% 70% at 20% 80%, oklch(0.28 0.08 320 / 0.55), rgba(9,9,9,0) 70%)" }}>
              <div data-wl="0.5" style={{ position: "absolute", inset: 0, background: "radial-gradient(60% 40% at 70% 30%, rgba(190,200,230,.09), rgba(0,0,0,0) 70%)", filter: "blur(6px)" }} />
              <div data-wl="0.8" style={{ position: "absolute", right: "12%", bottom: "16%", width: 200, height: 200, borderRadius: "50%", background: "radial-gradient(circle, rgba(255,236,190,.16), rgba(0,0,0,0) 66%)", animation: "ev-breathe 5s ease-in-out infinite" }} />
              <div className="ev-world-content" style={{ position: "relative", maxWidth: 620 }}>
                <div style={{ fontFamily: "var(--font-plex-mono), monospace", fontSize: 11, letterSpacing: ".3em", color: "oklch(0.78 0.13 320)", marginBottom: 16 }}>WORLD 01</div>
                <h3 style={{ margin: 0, fontSize: "clamp(44px,6vw,92px)", fontWeight: 800, letterSpacing: "-0.04em", lineHeight: 0.94 }}>Haunted Mansion</h3>
                <p style={{ margin: "22px 0 0", maxWidth: 440, fontSize: 16, fontWeight: 200, lineHeight: 1.65, color: "rgba(236,235,240,.6)" }}>
                  Fog under every door. A chandelier that only falls when you look away. Something in the hallway is counting your steps.
                </p>
                <div style={{ marginTop: 28, display: "flex", gap: 10, flexWrap: "wrap", fontFamily: "var(--font-plex-mono), monospace", fontSize: "10.5px", letterSpacing: ".16em", textTransform: "uppercase", color: "rgba(236,235,240,.55)" }}>
                  {["Fog", "Lightning", "Eyes watching"].map((tag) => (
                    <span key={tag} style={{ padding: "8px 14px", border: "1px solid rgba(255,255,255,.14)", borderRadius: 999 }}>
                      {tag}
                    </span>
                  ))}
                </div>
              </div>
              <WorldImage src="/scenes/Landing%20Page/haunted.png" alt="Haunted Mansion" accent="oklch(0.78 0.13 320 / 0.5)" />
            </article>

            <article className="ev-world-article" style={{ position: "relative", flex: "0 0 100vw", height: "100%", display: "flex", alignItems: "center", justifyContent: "space-between", gap: "4vw", padding: "0 8vw", overflow: "hidden", background: "radial-gradient(80% 70% at 80% 70%, oklch(0.3 0.09 230 / 0.6), rgba(9,9,9,0) 70%)" }}>
              <div data-wl="0.6" style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: "38vh", background: "linear-gradient(180deg, rgba(0,0,0,0), oklch(0.3 0.1 230 / 0.5))", maskImage: "radial-gradient(120% 100% at 50% 100%, #000, transparent)" }} />
              <div className="ev-world-content" style={{ position: "relative", maxWidth: 620 }}>
                <div style={{ fontFamily: "var(--font-plex-mono), monospace", fontSize: 11, letterSpacing: ".3em", color: "oklch(0.82 0.12 200)", marginBottom: 16 }}>WORLD 02</div>
                <h3 style={{ margin: 0, fontSize: "clamp(44px,6vw,92px)", fontWeight: 800, letterSpacing: "-0.04em", lineHeight: 0.94 }}>Pirate Ship</h3>
                <p style={{ margin: "22px 0 0", maxWidth: 440, fontSize: 16, fontWeight: 200, lineHeight: 1.65, color: "rgba(236,235,240,.6)" }}>
                  The hull groans in six-eight time. Ropes retie themselves. The treasure is real — the map is the puzzle.
                </p>
                <div style={{ marginTop: 28, display: "flex", gap: 10, flexWrap: "wrap", fontFamily: "var(--font-plex-mono), monospace", fontSize: "10.5px", letterSpacing: ".16em", textTransform: "uppercase", color: "rgba(236,235,240,.55)" }}>
                  {["Waves", "Cannons", "Knots"].map((tag) => (
                    <span key={tag} style={{ padding: "8px 14px", border: "1px solid rgba(255,255,255,.14)", borderRadius: 999 }}>
                      {tag}
                    </span>
                  ))}
                </div>
              </div>
              <WorldImage src="/scenes/Landing%20Page/pirate.png" alt="Pirate Ship" accent="oklch(0.82 0.12 200 / 0.5)" />
            </article>

            <article className="ev-world-article" style={{ position: "relative", flex: "0 0 100vw", height: "100%", display: "flex", alignItems: "center", justifyContent: "space-between", gap: "4vw", padding: "0 8vw", overflow: "hidden", background: "radial-gradient(70% 70% at 60% 40%, oklch(0.3 0.12 265 / 0.55), rgba(9,9,9,0) 72%)" }}>
              <div data-wl="0.7" style={{ position: "absolute", right: "30%", bottom: "22%", width: 340, height: 340, borderRadius: "50%", background: "radial-gradient(circle, oklch(0.5 0.16 265 / 0.35), rgba(0,0,0,0) 68%)", filter: "blur(8px)", animation: "ev-breathe 9s ease-in-out infinite" }} />
              <div className="ev-world-content" style={{ position: "relative", maxWidth: 620 }}>
                <div style={{ fontFamily: "var(--font-plex-mono), monospace", fontSize: 11, letterSpacing: ".3em", color: "oklch(0.84 0.12 250)", marginBottom: 16 }}>WORLD 03</div>
                <h3 style={{ margin: 0, fontSize: "clamp(44px,6vw,92px)", fontWeight: 800, letterSpacing: "-0.04em", lineHeight: 0.94 }}>Space Station</h3>
                <p style={{ margin: "22px 0 0", maxWidth: 440, fontSize: 16, fontWeight: 200, lineHeight: 1.65, color: "rgba(236,235,240,.6)" }}>
                  Gravity is a setting here, and someone changed it. Debris drifts through the airlock in a pattern that spells a number.
                </p>
                <div style={{ marginTop: 28, display: "flex", gap: 10, flexWrap: "wrap", fontFamily: "var(--font-plex-mono), monospace", fontSize: "10.5px", letterSpacing: ".16em", textTransform: "uppercase", color: "rgba(236,235,240,.55)" }}>
                  {["Zero-G", "Satellites", "Alien tech"].map((tag) => (
                    <span key={tag} style={{ padding: "8px 14px", border: "1px solid rgba(255,255,255,.14)", borderRadius: 999 }}>
                      {tag}
                    </span>
                  ))}
                </div>
              </div>
              <WorldImage src="/scenes/Landing%20Page/space-station.png" alt="Space Station" accent="oklch(0.84 0.12 250 / 0.5)" />
            </article>

            <article className="ev-world-article" style={{ position: "relative", flex: "0 0 100vw", height: "100%", display: "flex", alignItems: "center", justifyContent: "space-between", gap: "4vw", padding: "0 8vw", overflow: "hidden", background: "radial-gradient(75% 70% at 30% 60%, oklch(0.32 0.09 85 / 0.42), rgba(9,9,9,0) 70%)" }}>
              <div data-wl="1.1" style={{ position: "absolute", left: "34%", bottom: "20%", width: 66, height: 66, borderRadius: "50%", border: "1px solid oklch(0.8 0.14 85 / 0.45)", animation: "ev-breathe 6s ease-in-out infinite" }} />
              <div className="ev-world-content" style={{ position: "relative", maxWidth: 620 }}>
                <div style={{ fontFamily: "var(--font-plex-mono), monospace", fontSize: 11, letterSpacing: ".3em", color: "oklch(0.84 0.12 85)", marginBottom: 16 }}>WORLD 04</div>
                <h3 style={{ margin: 0, fontSize: "clamp(44px,6vw,92px)", fontWeight: 800, letterSpacing: "-0.04em", lineHeight: 0.94 }}>Jungle Adventure</h3>
                <p style={{ margin: "22px 0 0", maxWidth: 440, fontSize: 16, fontWeight: 200, lineHeight: 1.65, color: "rgba(236,235,240,.6)" }}>
                  You&apos;re deep in the canopy chasing a legend. The rope bridge sways when nothing is on it. The temple counts your steps before you take them.
                </p>
                <div style={{ marginTop: 28, display: "flex", gap: 10, flexWrap: "wrap", fontFamily: "var(--font-plex-mono), monospace", fontSize: "10.5px", letterSpacing: ".16em", textTransform: "uppercase", color: "rgba(236,235,240,.55)" }}>
                  {["Rope bridge", "Ruins", "Golden idol"].map((tag) => (
                    <span key={tag} style={{ padding: "8px 14px", border: "1px solid rgba(255,255,255,.14)", borderRadius: 999 }}>
                      {tag}
                    </span>
                  ))}
                </div>
              </div>
              <WorldImage src="/scenes/Landing%20Page/jungle.png" alt="Jungle Adventure" accent="oklch(0.84 0.12 85 / 0.5)" />
            </article>

            <article className="ev-world-article" style={{ position: "relative", flex: "0 0 100vw", height: "100%", display: "flex", alignItems: "center", justifyContent: "space-between", gap: "4vw", padding: "0 8vw", overflow: "hidden", background: "radial-gradient(75% 70% at 70% 70%, oklch(0.3 0.14 200 / 0.5), rgba(9,9,9,0) 70%)" }}>
              <div data-wl="1.5" style={{ position: "absolute", right: "22%", top: "38%", width: 8, height: 8, borderRadius: "50%", background: "oklch(0.9 0.2 195)", boxShadow: "0 0 18px oklch(0.85 0.22 195)", animation: "ev-drift 8s ease-in-out infinite" }} />
              <div data-wl="1.5" style={{ position: "absolute", right: "32%", top: "56%", width: 6, height: 6, borderRadius: "50%", background: "oklch(0.85 0.22 320)", boxShadow: "0 0 16px oklch(0.8 0.24 320)", animation: "ev-drift 11s ease-in-out infinite reverse" }} />
              <div className="ev-world-content" style={{ position: "relative", maxWidth: 620 }}>
                <div style={{ fontFamily: "var(--font-plex-mono), monospace", fontSize: 11, letterSpacing: ".3em", color: "oklch(0.84 0.16 195)", marginBottom: 16 }}>WORLD 05</div>
                <h3 style={{ margin: 0, fontSize: "clamp(44px,6vw,92px)", fontWeight: 800, letterSpacing: "-0.04em", lineHeight: 0.94 }}>Cyber City</h3>
                <p style={{ margin: "22px 0 0", maxWidth: 440, fontSize: 16, fontWeight: 200, lineHeight: 1.65, color: "rgba(236,235,240,.6)" }}>
                  The grid went dark under a rogue AI&apos;s control. Every terminal blinks the same cursor, waiting for you to type the wrong thing.
                </p>
                <div style={{ marginTop: 28, display: "flex", gap: 10, flexWrap: "wrap", fontFamily: "var(--font-plex-mono), monospace", fontSize: "10.5px", letterSpacing: ".16em", textTransform: "uppercase", color: "rgba(236,235,240,.55)" }}>
                  {["Neon grid", "Rogue AI", "Firewalls"].map((tag) => (
                    <span key={tag} style={{ padding: "8px 14px", border: "1px solid rgba(255,255,255,.14)", borderRadius: 999 }}>
                      {tag}
                    </span>
                  ))}
                </div>
              </div>
              <WorldImage src="/scenes/Landing%20Page/cyber.png" alt="Cyber City" accent="oklch(0.84 0.16 195 / 0.5)" />
            </article>

            <article className="ev-world-article" style={{ position: "relative", flex: "0 0 100vw", height: "100%", display: "flex", alignItems: "center", justifyContent: "space-between", gap: "4vw", padding: "0 8vw", overflow: "hidden", background: "radial-gradient(70% 70% at 26% 44%, oklch(0.3 0.11 300 / 0.5), rgba(9,9,9,0) 70%)" }}>
              <div className="ev-world-content" style={{ position: "relative", maxWidth: 620 }}>
                <div style={{ fontFamily: "var(--font-plex-mono), monospace", fontSize: 11, letterSpacing: ".3em", color: "oklch(0.8 0.15 300)", marginBottom: 16 }}>WORLD 06</div>
                <h3 style={{ margin: 0, fontSize: "clamp(44px,6vw,92px)", fontWeight: 800, letterSpacing: "-0.04em", lineHeight: 0.94 }}>Detective Mystery</h3>
                <p style={{ margin: "22px 0 0", maxWidth: 440, fontSize: 16, fontWeight: 200, lineHeight: 1.65, color: "rgba(236,235,240,.6)" }}>
                  A jewel vanished from the museum an hour before closing. Every alibi checks out. Someone in this room is lying to you specifically.
                </p>
                <div style={{ marginTop: 28, display: "flex", gap: 10, flexWrap: "wrap", fontFamily: "var(--font-plex-mono), monospace", fontSize: "10.5px", letterSpacing: ".16em", textTransform: "uppercase", color: "rgba(236,235,240,.55)" }}>
                  {["Clues", "Alibis", "The culprit"].map((tag) => (
                    <span key={tag} style={{ padding: "8px 14px", border: "1px solid rgba(255,255,255,.14)", borderRadius: 999 }}>
                      {tag}
                    </span>
                  ))}
                </div>
              </div>
              <WorldImage src="/scenes/Landing%20Page/detective.png" alt="Detective Mystery" accent="oklch(0.8 0.15 300 / 0.5)" />
            </article>

            <article className="ev-world-article" style={{ position: "relative", flex: "0 0 100vw", height: "100%", display: "flex", alignItems: "center", justifyContent: "space-between", gap: "4vw", padding: "0 8vw", overflow: "hidden", background: "radial-gradient(70% 70% at 66% 50%, oklch(0.36 0.07 220 / 0.5), rgba(9,9,9,0) 72%)" }}>
              <div data-wl="0.6" style={{ position: "absolute", inset: 0, background: "radial-gradient(50% 40% at 70% 30%, rgba(220,245,255,.1), rgba(0,0,0,0) 70%)" }} />
              <div className="ev-world-content" style={{ position: "relative", maxWidth: 620 }}>
                <div style={{ fontFamily: "var(--font-plex-mono), monospace", fontSize: 11, letterSpacing: ".3em", color: "oklch(0.88 0.09 220)", marginBottom: 16 }}>WORLD 07</div>
                <h3 style={{ margin: 0, fontSize: "clamp(44px,6vw,92px)", fontWeight: 800, letterSpacing: "-0.04em", lineHeight: 0.94 }}>Time Travel</h3>
                <p style={{ margin: "22px 0 0", maxWidth: 440, fontSize: 16, fontWeight: 200, lineHeight: 1.65, color: "rgba(236,235,240,.6)" }}>
                  The machine scattered pieces of the timeline across itself. Fix a fracture out of order and you&apos;ll remember a today that never happened.
                </p>
                <div style={{ marginTop: 28, display: "flex", gap: 10, flexWrap: "wrap", fontFamily: "var(--font-plex-mono), monospace", fontSize: "10.5px", letterSpacing: ".16em", textTransform: "uppercase", color: "rgba(236,235,240,.55)" }}>
                  {["Paradox", "Fractures", "The last fix"].map((tag) => (
                    <span key={tag} style={{ padding: "8px 14px", border: "1px solid rgba(255,255,255,.14)", borderRadius: 999 }}>
                      {tag}
                    </span>
                  ))}
                </div>
              </div>
              <WorldImage src="/scenes/Landing%20Page/time.png" alt="Time Travel" accent="oklch(0.88 0.09 220 / 0.5)" />
            </article>
          </div>
          </div>
        </div>
      </section>

      {/* Path (35 tasks) */}
      <section ref={pathSecRef} style={{ position: "relative", zIndex: 5, height: "260vh" }}>
        <div style={{ position: "sticky", top: 0, height: "100vh", overflow: "hidden", display: "flex", flexDirection: "column", justifyContent: "center", gap: "clamp(12px,1.8vh,26px)", padding: "clamp(56px,9vh,120px) 0 clamp(28px,5vh,72px)" }}>
          <div style={{ textAlign: "center", padding: "0 8vw" }}>
            <div style={{ fontFamily: "var(--font-plex-mono), monospace", fontSize: 11, letterSpacing: ".32em", textTransform: "uppercase", color: "oklch(0.8 0.15 195)", marginBottom: 14 }}>Chapter 03 — The Path</div>
            <h2 style={{ margin: 0, fontSize: "clamp(38px,5.2vw,84px)", fontWeight: 800, letterSpacing: "-0.04em", lineHeight: 0.95 }}>
              35 Challenges. <span style={{ color: "rgba(236,235,240,.42)", fontWeight: 200 }}>One current.</span>
            </h2>
          </div>
          <canvas ref={pathCanvasRef} style={{ width: "100%", flex: "1 1 auto", minHeight: 150, display: "block" }} />
          <div className="ev-type-row" style={{ display: "flex", gap: "clamp(8px,1vw,14px)", justifyContent: "center", flexWrap: "nowrap", padding: "0 4vw", flex: "0 0 auto" }}>
            {PUZZLE_TYPES.map((pt, i) => (
              <div
                key={pt.label}
                className="ev-type-card"
                onMouseEnter={() => setHType(i)}
                onMouseLeave={() => setHType(-1)}
                style={
                  {
                    position: "relative",
                    flex: "1 1 0",
                    minWidth: 0,
                    maxWidth: 215,
                    padding: "18px 16px",
                    borderRadius: 18,
                    background: "rgba(255,255,255,.035)",
                    border: "1px solid rgba(255,255,255,.1)",
                    backdropFilter: "blur(12px)",
                    cursor: "default",
                    transition: "transform .45s cubic-bezier(.2,.8,.2,1), border-color .45s ease",
                    ["--ev-type-hover" as string]: `${pt.accent} / 0.5`,
                  } as React.CSSProperties
                }
              >
                {i === 0 && <div style={{ fontSize: 26, fontWeight: 800, color: pt.accent }}>?</div>}
                {i === 1 && (
                  <div style={{ display: "flex", gap: 4, alignItems: "center", height: 26 }}>
                    <span style={{ width: 26, height: 2, background: pt.accent }} />
                    <span style={{ width: 8, height: 8, borderRadius: "50%", border: `2px solid ${pt.accent}` }} />
                    <span style={{ width: 14, height: 2, background: pt.accent }} />
                  </div>
                )}
                {i === 2 && <div style={{ height: 26, fontFamily: "var(--font-plex-mono), monospace", fontSize: 20, color: pt.accent }}>7 · 3 · 12</div>}
                {i === 3 && <div style={{ height: 26, fontFamily: "var(--font-plex-mono), monospace", fontSize: 20, letterSpacing: ".24em", color: pt.accent }}>A_E</div>}
                {i === 4 && (
                  <div style={{ height: 26, display: "flex", gap: 6, alignItems: "center" }}>
                    <span style={{ width: 14, height: 14, border: `2px solid ${pt.accent}` }} />
                    <span style={{ width: 14, height: 14, border: `2px solid ${pt.accent}`, borderRadius: "50%" }} />
                    <span style={{ width: 14, height: 14, border: `2px solid ${pt.accent}`, transform: "rotate(45deg)" }} />
                  </div>
                )}
                <div style={{ marginTop: 12, fontSize: 15, fontWeight: 600 }}>{pt.label}</div>
                <div style={{ marginTop: 6, minHeight: 36, fontSize: 12, fontWeight: 200, lineHeight: 1.4, color: "rgba(236,235,240,.6)", transition: "opacity .4s ease", opacity: t(i) }}>{pt.detail}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Difficulty */}
      <section style={{ position: "relative", zIndex: 6, minHeight: "110vh", display: "flex", flexDirection: "column", justifyContent: "center", padding: "14vh 6vw", gap: "7vh" }}>
        <div style={{ textAlign: "center" }}>
          <div style={{ fontFamily: "var(--font-plex-mono), monospace", fontSize: 11, letterSpacing: ".32em", textTransform: "uppercase", color: "oklch(0.8 0.15 195)", marginBottom: 14 }}>Chapter 04 — Choose your descent</div>
          <h2 style={{ margin: 0, fontSize: "clamp(36px,4.8vw,78px)", fontWeight: 800, letterSpacing: "-0.04em" }}>Three portals. No going back.</h2>
        </div>
        <div style={{ display: "flex", gap: "clamp(20px,3vw,56px)", justifyContent: "center", alignItems: "stretch", flexWrap: "wrap" }}>
          {DIFFICULTIES.map((diff, i) => (
            <Link
              key={diff.name}
              href="/levels"
              className="ev-diff-outer"
              onMouseEnter={() => setHDiff(i)}
              onMouseLeave={() => setHDiff(-1)}
              onMouseMove={onMagnet}
              style={{
                position: "relative",
                flex: "0 1 340px",
                height: "56vh",
                minHeight: 440,
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "flex-end",
                padding: "34px 28px",
                cursor: "pointer",
                transition: "transform .6s cubic-bezier(.2,.8,.2,1)",
              }}
            >
              <div
                className="ev-diff-inner"
                style={
                  {
                    position: "absolute",
                    left: "50%",
                    top: "6%",
                    width: 250,
                    height: 340,
                    transform: "translateX(-50%)",
                    borderRadius: "250px 250px 24px 24px",
                    border: `1px solid oklch(0.8 0.14 ${diff.hue} / 0.5)`,
                    background: `radial-gradient(70% 60% at 50% 70%, oklch(0.5 0.14 ${diff.hue} / 0.5), rgba(9,9,9,.2) 70%)`,
                    boxShadow: `0 0 90px oklch(0.6 0.16 ${diff.hue} / 0.35), 0 0 60px oklch(0.6 0.16 ${diff.hue} / 0.25) inset`,
                    transition: "box-shadow .6s ease, transform .6s cubic-bezier(.2,.8,.2,1)",
                    ["--ev-diff-hover-shadow" as string]: `0 0 150px oklch(0.7 0.18 ${diff.hue} / 0.6), 0 0 90px oklch(0.7 0.18 ${diff.hue} / 0.4) inset`,
                  } as React.CSSProperties
                }
              />
              <div style={{ position: "absolute", left: "50%", top: "24%", width: 120, height: 120, transform: "translateX(-50%)", borderRadius: "50%", background: `radial-gradient(circle, oklch(0.9 0.16 ${diff.hue} / 0.5), rgba(0,0,0,0) 68%)`, animation: `ev-breathe ${5.5 - i * 0.85}s ease-in-out infinite` }} />
              <div style={{ position: "relative", textAlign: "center" }}>
                <div style={{ fontFamily: "var(--font-plex-mono), monospace", fontSize: 11, letterSpacing: ".3em", textTransform: "uppercase", color: `oklch(0.85 0.14 ${diff.hue})` }}>{diff.level}</div>
                <div style={{ marginTop: 10, fontSize: 30, fontWeight: 800, letterSpacing: "-0.03em" }}>{diff.name}</div>
                <div style={{ marginTop: 14, fontSize: 13, fontWeight: 200, lineHeight: 1.6, color: "rgba(236,235,240,.62)", transition: "opacity .45s ease", opacity: d(i) }}>
                  {diff.detail}
                  <br />
                  {diff.pace}
                </div>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Auto-save */}
      <section style={{ position: "relative", zIndex: 7, minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", gap: "clamp(40px,7vw,120px)", padding: "12vh 8vw", flexWrap: "wrap" }}>
        <div style={{ position: "relative", width: 300, height: 340, display: "flex", alignItems: "center", justifyContent: "center" }}>
          <div style={{ position: "absolute", width: 280, height: 280, borderRadius: "50%", background: "radial-gradient(circle, oklch(0.55 0.17 195 / 0.35), rgba(9,9,9,0) 66%)", animation: "ev-breathe 6s ease-in-out infinite" }} />
          <div style={{ position: "absolute", width: 150, height: 150, transform: "rotate(45deg)", background: "linear-gradient(150deg, oklch(0.86 0.13 195 / 0.85), oklch(0.6 0.19 300 / 0.6))", border: "1px solid rgba(255,255,255,.4)", boxShadow: "0 0 70px oklch(0.7 0.16 220 / 0.6), 0 0 40px rgba(255,255,255,.25) inset", animation: "ev-crystal 7s ease-in-out infinite" }} />
          <div style={{ ["--ev-cx" as string]: "-118px", ["--ev-cy" as string]: "96px", position: "absolute", left: "calc(50% + 118px)", top: "calc(50% - 96px)", width: 7, height: 7, borderRadius: "50%", background: "oklch(0.92 0.15 195)", boxShadow: "0 0 14px oklch(0.88 0.16 195)", animation: "ev-charge 3.4s ease-in-out infinite" } as React.CSSProperties} />
          <div style={{ ["--ev-cx" as string]: "104px", ["--ev-cy" as string]: "110px", position: "absolute", left: "calc(50% - 104px)", top: "calc(50% - 110px)", width: 6, height: 6, borderRadius: "50%", background: "oklch(0.9 0.16 300)", boxShadow: "0 0 14px oklch(0.85 0.17 300)", animation: "ev-charge 3.4s ease-in-out .9s infinite" } as React.CSSProperties} />
          <div style={{ ["--ev-cx" as string]: "-96px", ["--ev-cy" as string]: "-124px", position: "absolute", left: "calc(50% + 96px)", top: "calc(50% + 124px)", width: 6, height: 6, borderRadius: "50%", background: "oklch(0.9 0.15 165)", boxShadow: "0 0 14px oklch(0.85 0.16 165)", animation: "ev-charge 3.4s ease-in-out 1.8s infinite" } as React.CSSProperties} />
          <div style={{ position: "absolute", width: 210, height: 210, borderRadius: "50%", border: "1px solid oklch(0.85 0.14 195 / 0.35)", animation: "ev-pulseRing 3.4s ease-out infinite" }} />
        </div>
        <div style={{ maxWidth: 520 }}>
          <div style={{ fontFamily: "var(--font-plex-mono), monospace", fontSize: 11, letterSpacing: ".32em", textTransform: "uppercase", color: "oklch(0.8 0.15 195)", marginBottom: 16 }}>Chapter 05 — The Memory Crystal</div>
          <h2 style={{ margin: 0, fontSize: "clamp(34px,4.4vw,68px)", fontWeight: 800, letterSpacing: "-0.04em", lineHeight: 0.98 }}>Progress saves itself.</h2>
          <p style={{ margin: "22px 0 0", fontSize: 17, fontWeight: 200, lineHeight: 1.65, color: "rgba(236,235,240,.65)" }}>
            Every solved lock, every found fragment — stored quietly in your browser. Close the tab mid-puzzle. The room stays exactly as you left it.
          </p>
          <div style={{ marginTop: 26, display: "inline-flex", alignItems: "center", gap: 10, padding: "11px 18px", borderRadius: 999, background: "rgba(255,255,255,.04)", border: "1px solid oklch(0.8 0.15 195 / 0.35)", fontFamily: "var(--font-plex-mono), monospace", fontSize: 11, letterSpacing: ".18em", textTransform: "uppercase", color: "oklch(0.86 0.13 195)" }}>
            <span style={{ width: 7, height: 7, borderRadius: "50%", background: "oklch(0.88 0.16 165)", boxShadow: "0 0 12px oklch(0.85 0.17 165)", animation: "ev-breathe 2.2s ease-in-out infinite" }} />
            Save complete · never lose your journey
          </div>
        </div>
      </section>

      {/* Final CTA */}
      <section ref={ctaSecRef} style={{ position: "relative", zIndex: 8, height: "220vh" }}>
        <div style={{ position: "sticky", top: 0, height: "100vh", overflow: "hidden", display: "flex", alignItems: "center", justifyContent: "center", perspective: "1400px" }}>
          <div ref={ctaDoorWrapRef} style={{ position: "absolute", width: "min(58vw,760px)", height: "78vh", transformStyle: "preserve-3d", willChange: "transform" }}>
            <div ref={ctaLightRef} style={{ position: "absolute", inset: "-30%", background: "radial-gradient(50% 50% at 50% 50%, rgba(255,255,255,.9), oklch(0.82 0.14 195 / 0.5) 32%, rgba(9,9,9,0) 70%)", opacity: 0 }} />
            <div ref={ctaLeafLRef} style={{ position: "absolute", left: 0, top: 0, width: "50%", height: "100%", transformOrigin: "left center", background: "linear-gradient(100deg, #14121C, #08080C)", border: "1px solid oklch(0.74 0.16 300 / 0.5)", boxShadow: "0 0 100px oklch(0.5 0.2 300 / 0.35)", transition: "transform .1s linear" }}>
              <div style={{ position: "absolute", right: "14%", top: "46%", width: "26%", height: 2, background: "oklch(0.8 0.15 300 / 0.6)", boxShadow: "0 0 14px oklch(0.75 0.18 300)" }} />
              <div style={{ position: "absolute", inset: "8%", border: "1px solid rgba(255,255,255,.06)" }} />
            </div>
            <div ref={ctaLeafRRef} style={{ position: "absolute", right: 0, top: 0, width: "50%", height: "100%", transformOrigin: "right center", background: "linear-gradient(260deg, #14121C, #08080C)", border: "1px solid oklch(0.76 0.14 195 / 0.5)", boxShadow: "0 0 100px oklch(0.5 0.16 195 / 0.3)", transition: "transform .1s linear" }}>
              <div style={{ position: "absolute", left: "14%", top: "46%", width: "26%", height: 2, background: "oklch(0.85 0.14 195 / 0.6)", boxShadow: "0 0 14px oklch(0.8 0.15 195)" }} />
              <div style={{ position: "absolute", inset: "8%", border: "1px solid rgba(255,255,255,.06)" }} />
            </div>
            <div ref={ctaLockRef} style={{ position: "absolute", left: "50%", top: "46%", width: 74, height: 74, transform: "translate(-50%,-50%) rotate(45deg)", border: "1px solid oklch(0.86 0.14 195 / 0.7)", background: "rgba(9,9,9,.7)", boxShadow: "0 0 40px oklch(0.8 0.15 195 / 0.5)" }} />
          </div>

          <div style={{ position: "relative", zIndex: 3, textAlign: "center", padding: "0 8vw" }}>
            <h2 style={{ margin: 0, fontSize: "clamp(42px,6.6vw,116px)", fontWeight: 800, letterSpacing: "-0.05em", lineHeight: 0.9, textWrap: "balance", textShadow: "0 0 80px rgba(10,10,14,.9), 0 0 30px rgba(10,10,14,.9)" }}>
              The Escape
              <br />
              Begins Here
            </h2>
            <div style={{ marginTop: 44, display: "flex", justifyContent: "center" }}>
              <Link
                href="/levels"
                className="ev-final-cta"
                onMouseEnter={onCta}
                onMouseLeave={offCta}
                onMouseMove={onMagnet}
                style={{
                  position: "relative",
                  overflow: "hidden",
                  border: 0,
                  cursor: "pointer",
                  padding: "23px 54px",
                  borderRadius: 999,
                  fontFamily: "var(--font-sora), sans-serif",
                  fontSize: 17,
                  fontWeight: 700,
                  letterSpacing: "-0.01em",
                  color: "#07060B",
                  background: "linear-gradient(100deg, #FFFFFF, oklch(0.9 0.11 195) 50%, oklch(0.84 0.13 300))",
                  boxShadow: "0 22px 90px oklch(0.7 0.16 250 / 0.6)",
                  transition: "box-shadow .5s ease",
                  display: "inline-flex",
                }}
              >
                Play EscapeVerse
                <span style={{ position: "absolute", top: 0, bottom: 0, left: 0, width: "30%", background: "linear-gradient(90deg, rgba(255,255,255,0), rgba(255,255,255,.7), rgba(255,255,255,0))", animation: "ev-sweep 3s ease-in-out infinite", pointerEvents: "none" }} />
              </Link>
            </div>
            <div style={{ marginTop: 22, fontFamily: "var(--font-plex-mono), monospace", fontSize: "10.5px", letterSpacing: ".26em", textTransform: "uppercase", color: "rgba(236,235,240,.45)" }}>Free to start · no account · saves locally</div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer style={{ position: "relative", zIndex: 9, padding: "16vh 6vw 8vh", background: "linear-gradient(180deg, rgba(9,9,9,0), #060608 30%)", overflow: "hidden" }}>
        <div style={{ position: "absolute", inset: 0, backgroundImage: "linear-gradient(rgba(120,160,255,.055) 1px, rgba(0,0,0,0) 1px),linear-gradient(90deg, rgba(120,160,255,.055) 1px, rgba(0,0,0,0) 1px)", backgroundSize: "44px 44px", maskImage: "radial-gradient(90% 80% at 50% 30%, #000, transparent)" }} />
        {/* Purely ambient "blueprint" texture behind the footer content —
            it used to also carry a "FLOORPLAN · SUB-LEVEL 07" text label,
            but that label is absolutely positioned independent of the flex
            row below it, and at some viewport widths the "secret note" card
            (also right-aligned, in that same row) lands in the exact same
            spot — the two text strings rendered stacked on top of each
            other, unreadable. Dropping the label removes the only thing
            that could collide with real content; the box/line decoration
            alone is harmless background texture. */}
        <div data-depth="0.22" style={{ position: "absolute", right: "8vw", top: "10vh", width: 340, height: 260, border: "1px solid rgba(150,190,255,.14)", transform: "rotate(-3deg)", background: "linear-gradient(150deg, rgba(80,120,200,.07), rgba(0,0,0,0))", pointerEvents: "none" }}>
          <div style={{ position: "absolute", left: "12%", top: "18%", width: "46%", height: "40%", border: "1px solid rgba(150,190,255,.18)" }} />
          <div style={{ position: "absolute", right: "14%", bottom: "16%", width: "30%", height: "34%", border: "1px solid rgba(150,190,255,.18)" }} />
        </div>

        <div style={{ position: "relative", display: "flex", gap: "clamp(30px,5vw,90px)", flexWrap: "wrap", alignItems: "flex-start" }}>
          <div style={{ flex: "1 1 320px", maxWidth: 420 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 18 }}>
              <div style={{ width: 10, height: 10, transform: "rotate(45deg)", background: "oklch(0.8 0.15 195)", boxShadow: "0 0 16px oklch(0.8 0.15 195)" }} />
              <span style={{ fontSize: 19, fontWeight: 700, letterSpacing: "-0.02em" }}>EscapeVerse</span>
            </div>
            <p style={{ margin: 0, fontSize: 14, fontWeight: 200, lineHeight: 1.7, color: "rgba(236,235,240,.5)" }}>A room-by-room descent through seven worlds. Built for people who read the note twice.</p>
            <div style={{ marginTop: 26, display: "flex", gap: 22, alignItems: "flex-end" }}>
              <div style={{ position: "relative", width: 16, height: 56, background: "linear-gradient(180deg, rgba(255,240,210,.9), rgba(255,225,170,.35))", borderRadius: 3 }}>
                <div style={{ position: "absolute", left: "50%", bottom: "100%", width: 12, height: 22, transform: "translateX(-50%)", borderRadius: "50% 50% 40% 40%", background: "radial-gradient(circle at 50% 70%, #fff, oklch(0.85 0.15 75) 55%, rgba(255,180,80,0) 78%)", animation: "ev-flame 1.4s ease-in-out infinite" }} />
              </div>
              <div style={{ position: "relative", width: 13, height: 38, background: "linear-gradient(180deg, rgba(255,240,210,.75), rgba(255,225,170,.28))", borderRadius: 3 }}>
                <div style={{ position: "absolute", left: "50%", bottom: "100%", width: 10, height: 18, transform: "translateX(-50%)", borderRadius: "50% 50% 40% 40%", background: "radial-gradient(circle at 50% 70%, #fff, oklch(0.85 0.15 75) 55%, rgba(255,180,80,0) 78%)", animation: "ev-flame 1.9s ease-in-out infinite" }} />
              </div>
            </div>
          </div>

          <div
            onClick={() => setSecret((s) => !s)}
            className="ev-secret-card"
            style={{
              flex: "0 1 260px",
              position: "relative",
              padding: 22,
              transform: "rotate(1.4deg)",
              background: "linear-gradient(150deg, rgba(255,250,235,.075), rgba(255,250,235,.02))",
              border: "1px solid rgba(255,245,220,.14)",
              cursor: "pointer",
              transition: "transform .5s cubic-bezier(.2,.8,.2,1), border-color .5s ease",
            }}
          >
            <div style={{ fontFamily: "var(--font-plex-mono), monospace", fontSize: 10, letterSpacing: ".24em", textTransform: "uppercase", color: "rgba(255,240,205,.45)" }}>Note found in the corridor</div>
            <div style={{ marginTop: 12, fontSize: 15, fontWeight: 200, lineHeight: 1.6, color: "rgba(255,248,230,.8)" }}>{secret ? SECRET_FOUND : SECRET_LOCKED}</div>
            <div style={{ marginTop: 14, fontFamily: "var(--font-plex-mono), monospace", fontSize: "9.5px", letterSpacing: ".2em", textTransform: "uppercase", color: "oklch(0.85 0.13 85 / 0.7)" }}>{secret ? "Secret 01 — recovered" : "Tap to piece it together"}</div>
          </div>
        </div>

        <div style={{ position: "relative", marginTop: "9vh", paddingTop: 24, borderTop: "1px solid rgba(255,255,255,.07)", display: "flex", justifyContent: "space-between", gap: 20, flexWrap: "wrap", fontFamily: "var(--font-plex-mono), monospace", fontSize: 10, letterSpacing: ".22em", textTransform: "uppercase", color: "rgba(236,235,240,.32)" }}>
          <span>© 2026 EscapeVerse — Sub-level 07</span>
          <span ref={secretCountRef}>Secrets found {secret ? 1 : 0} / 1</span>
        </div>
      </footer>
    </div>
  );
}
