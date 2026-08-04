"use client";

import { useEffect, useRef } from "react";
import { sora, plexMono } from "@/lib/fonts";

// Ported from "EscapeVerse Ending.dc.html" (design project
// 87fde955-ede1-4144-81b4-9b49bb95abe2) — a single time-based cinematic
// (T = seconds since mount) driving every phase through `seg(T, a, b)`
// progress windows, same technique as every other ported design this
// session: refs mutated directly inside one rAF loop, no per-frame React
// state. Mounted only while the campaign-complete overlay is showing (the
// parent, CampaignHub, conditionally renders this component), so T always
// starts fresh at 0.

const cl = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const seg = (t: number, a: number, b: number) => cl((t - a) / (b - a));
const easeOut = (p: number) => 1 - Math.pow(1 - p, 3);
const easeInOut = (p: number) => (p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2);

const CONGRATS_LETTERS = "Congratulations".split("");
const TITLE_WORDS = ["You", "Have", "Escaped", "the", "EscapeVerse"];
const STATS = ["35 puzzles", "7 worlds", "one journey", "you solved them all"];
const ACCENT = "#7FE6FF";

type Rune = { left?: string; right?: string; top: string; w: number; h: number; rot: number; radius: string; line?: boolean };

function RuneSet({ side }: { side: "left" | "right" }) {
  const runes: Rune[] =
    side === "left"
      ? [
          { right: "16%", top: "28%", w: 88, h: 88, rot: 45, radius: "0%" },
          { right: "34%", top: "44%", w: 52, h: 52, rot: 0, radius: "50%" },
          { right: "12%", top: "58%", w: 120, h: 1, rot: 0, radius: "0%", line: true },
          { right: "26%", top: "66%", w: 64, h: 64, rot: 20, radius: "0%" },
          { right: "18%", top: "14%", w: 150, h: 1, rot: 0, radius: "0%", line: true },
        ]
      : [
          { left: "16%", top: "26%", w: 88, h: 88, rot: 45, radius: "0%" },
          { left: "32%", top: "42%", w: 58, h: 58, rot: 0, radius: "50%" },
          { left: "12%", top: "57%", w: 130, h: 1, rot: 0, radius: "0%", line: true },
          { left: "24%", top: "68%", w: 60, h: 60, rot: -16, radius: "0%" },
          { left: "18%", top: "12%", w: 140, h: 1, rot: 0, radius: "0%", line: true },
        ];
  return (
    <>
      {runes.map((r, i) => (
        <div
          key={i}
          data-rune
          style={{
            position: "absolute",
            ...(side === "left" ? { right: r.right } : { left: r.left }),
            top: r.top,
            width: r.w,
            height: r.h,
            transform: r.rot ? `rotate(${r.rot}deg)` : undefined,
            border: r.line ? undefined : `1px solid oklch(0.85 0.13 195 / 0.5)`,
            background: r.line ? "oklch(0.85 0.13 195 / 0.7)" : undefined,
            borderRadius: r.radius,
            opacity: 0,
          }}
        />
      ))}
    </>
  );
}

function DoorLeaf({ side, leafRef }: { side: "left" | "right"; leafRef: React.RefObject<HTMLDivElement | null> }) {
  const isLeft = side === "left";
  return (
    <div
      ref={leafRef}
      style={{
        position: "absolute",
        [isLeft ? "left" : "right"]: 0,
        top: 0,
        width: "50%",
        height: "100%",
        transformOrigin: isLeft ? "left center" : "right center",
        background: isLeft ? "linear-gradient(100deg,#191924 0%,#0C0C13 52%,#08080C 100%)" : "linear-gradient(260deg,#191924 0%,#0C0C13 52%,#08080C 100%)",
        border: `1px solid oklch(0.7 0.14 ${isLeft ? 285 : 200} / 0.35)`,
        [isLeft ? "borderRight" : "borderLeft"]: 0,
        overflow: "hidden",
        willChange: "transform",
      }}
    >
      <div style={{ position: "absolute", inset: "4%", border: "1px solid rgba(180,200,255,.07)" }} />
      <div style={{ position: "absolute", inset: "9%", border: "1px solid rgba(180,200,255,.05)" }} />
      <div
        style={{
          position: "absolute",
          [isLeft ? "right" : "left"]: 0,
          top: 0,
          bottom: 0,
          width: "9%",
          background: isLeft ? "linear-gradient(90deg, rgba(120,150,220,.06), rgba(200,225,255,.14))" : "linear-gradient(270deg, rgba(120,150,220,.06), rgba(200,225,255,.14))",
          [isLeft ? "borderLeft" : "borderRight"]: "1px solid rgba(200,225,255,.16)",
        }}
      />
      <div style={{ position: "absolute", left: 0, right: 0, top: "22%", height: 1, background: "rgba(190,215,255,.12)" }} />
      <div style={{ position: "absolute", left: 0, right: 0, top: "55%", height: 1, background: "rgba(190,215,255,.1)" }} />
      <div style={{ position: "absolute", left: 0, right: 0, top: "78%", height: 1, background: "rgba(190,215,255,.08)" }} />
      <RuneSet side={side} />
      <div data-flow style={{ position: "absolute", [isLeft ? "right" : "left"]: "9%", top: 0, bottom: 0, width: 2, overflow: "hidden", opacity: 0 }}>
        <div style={{ position: "absolute", left: 0, right: 0, height: "38%", background: "linear-gradient(180deg, rgba(180,235,255,0), oklch(0.9 0.14 195), rgba(180,235,255,0))", animation: `en-flow ${isLeft ? "4.6s" : "5.2s"} linear infinite${isLeft ? "" : " reverse"}` }} />
      </div>
      <div data-flow style={{ position: "absolute", [isLeft ? "left" : "right"]: isLeft ? "24%" : "22%", top: 0, bottom: 0, width: 1, overflow: "hidden", opacity: 0 }}>
        <div style={{ position: "absolute", left: 0, right: 0, height: "26%", background: "linear-gradient(180deg, rgba(200,215,255,0), oklch(0.85 0.15 285), rgba(200,215,255,0))", animation: `en-flow ${isLeft ? "6.4s" : "7.1s"} linear infinite${isLeft ? " reverse" : ""}` }} />
      </div>
    </div>
  );
}

function SymbolColumn({ count, style }: { count: number; style: React.CSSProperties }) {
  return (
    <div style={style}>
      {Array.from({ length: count }, (_, i) => (
        <span key={i} data-sym style={{ width: 15, height: 15, transform: "rotate(45deg)", border: "1px solid rgba(190,215,255,.2)", opacity: 0.25 }} />
      ))}
    </div>
  );
}

export function EscapeVerseEnding({ onReplay, onClose }: { onReplay: () => void; onClose: () => void }) {
  const rootRef = useRef<HTMLDivElement | null>(null);
  const camRef = useRef<HTMLDivElement | null>(null);
  const sceneRef = useRef<HTMLDivElement | null>(null);
  const chamberRef = useRef<HTMLDivElement | null>(null);
  const doorWrapRef = useRef<HTMLDivElement | null>(null);
  const leafLRef = useRef<HTMLDivElement | null>(null);
  const leafRRef = useRef<HTMLDivElement | null>(null);
  const gearARef = useRef<HTMLDivElement | null>(null);
  const gearBRef = useRef<HTMLDivElement | null>(null);
  const seamRef = useRef<HTMLDivElement | null>(null);
  const symbolsRef = useRef<HTMLDivElement | null>(null);
  const beyondRef = useRef<HTMLDivElement | null>(null);
  const fxRef = useRef<HTMLCanvasElement | null>(null);
  const raysRef = useRef<HTMLDivElement | null>(null);
  const glowRef = useRef<HTMLDivElement | null>(null);
  const whiteRef = useRef<HTMLDivElement | null>(null);
  const vigRef = useRef<HTMLDivElement | null>(null);
  const kickerRef = useRef<HTMLDivElement | null>(null);
  const headRef = useRef<HTMLDivElement | null>(null);
  const titleRef = useRef<HTMLDivElement | null>(null);
  const supportRef = useRef<HTMLDivElement | null>(null);
  const teaseRef = useRef<HTMLDivElement | null>(null);
  const btnsRef = useRef<HTMLDivElement | null>(null);
  const skipRef = useRef<HTMLDivElement | null>(null);
  const darkRef = useRef(false);

  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const mouse = { x: 0, y: 0, tx: 0, ty: 0 };
    const onMove = (e: MouseEvent) => {
      mouse.tx = (e.clientX / window.innerWidth) * 2 - 1;
      mouse.ty = (e.clientY / window.innerHeight) * 2 - 1;
    };
    window.addEventListener("mousemove", onMove, { passive: true });

    let vw = 0;
    let vh = 0;
    const size = () => {
      const dpr = Math.min(1.6, window.devicePixelRatio || 1);
      const c = fxRef.current;
      if (!c) return;
      const b = c.getBoundingClientRect();
      c.width = Math.round(b.width * dpr);
      c.height = Math.round(b.height * dpr);
      c.getContext("2d")?.setTransform(dpr, 0, 0, dpr, 0, 0);
      vw = b.width;
      vh = b.height;
    };
    size();
    window.addEventListener("resize", size);

    const dust = Array.from({ length: 150 }, () => ({
      x: Math.random(),
      y: Math.random(),
      d: 0.2 + Math.random() * 0.9,
      vy: -0.00006 - Math.random() * 0.00042,
      s: 0.5 + Math.random() * 1.9,
      ph: Math.random() * 6.28,
    }));
    let frag: Array<{ x: number; y: number; vx: number; vy: number; life: number; s: number }> = [];
    const emblem = Array.from({ length: 7 }, (_, i) => {
      const a = (i / 7) * 6.2832 - 1.5708;
      return { x: Math.cos(a) * 0.3, y: Math.sin(a) * 0.3 };
    });

    const runes = Array.from(rootRef.current?.querySelectorAll<HTMLElement>("[data-rune]") ?? []);
    const flows = Array.from(rootRef.current?.querySelectorAll<HTMLElement>("[data-flow]") ?? []);
    const syms = Array.from(symbolsRef.current?.querySelectorAll<HTMLElement>("[data-sym]") ?? []);
    const letters = Array.from(headRef.current?.querySelectorAll<HTMLElement>("[data-l]") ?? []);
    const words = Array.from(titleRef.current?.querySelectorAll<HTMLElement>("[data-w]") ?? []);

    function drawFx(T: number) {
      const c = fxRef.current;
      if (!c) return;
      const ctx = c.getContext("2d");
      if (!ctx) return;
      ctx.clearRect(0, 0, vw, vh);
      const openP = seg(T, 5, 8);
      const white = seg(T, 7.6, 8.6) * (1 - seg(T, 9.6, 12.6));
      const rise = seg(T, 1.4, 5);
      const lightFace = white > 0.3;
      const cx = vw / 2;
      const cy = vh / 2;

      for (const p of dust) {
        p.y += p.vy * (1 + rise * 2.4);
        if (p.y < -0.04) {
          p.y = 1.04;
          p.x = Math.random();
        }
        const px = p.x * vw + mouse.x * 26 * p.d + Math.sin(T * 0.5 + p.ph) * 12 * p.d;
        const py = p.y * vh + mouse.y * 18 * p.d;
        const tw = 0.45 + 0.55 * (0.5 + 0.5 * Math.sin(T * 1.4 + p.ph));
        const near = 1 - cl(Math.abs(px - cx) / (vw * 0.5));
        const lit = 0.06 + p.d * (0.16 + rise * 0.3 + openP * 0.5 * near);
        const col = lightFace ? "20,26,40" : "210,232,255";
        ctx.fillStyle = `rgba(${col},${(lit * tw * (lightFace ? 0.5 : 1)).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(px, py, p.s * (0.4 + p.d * 0.8), 0, 6.2832);
        ctx.fill();
      }

      if (openP > 0 && openP < 1 && frag.length < 220 && !reduced) {
        for (let k = 0; k < 4; k++) {
          const a = Math.random() * 6.2832;
          const sp = 1.4 + Math.random() * 5.4;
          frag.push({ x: cx, y: cy + (Math.random() - 0.5) * vh * 0.7, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp * 0.55, life: 1, s: 0.8 + Math.random() * 2.2 });
        }
      }
      frag = frag.filter((f) => {
        f.x += f.vx;
        f.y += f.vy;
        f.vx *= 0.985;
        f.vy *= 0.985;
        f.life -= 0.009;
        if (f.life <= 0) return false;
        ctx.fillStyle = `rgba(235,250,255,${(f.life * 0.75).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.s, 0, 6.2832);
        ctx.fill();
        return true;
      });

      const cons = seg(T, 12.6, 16.4);
      if (cons > 0) {
        const R = Math.min(vw, vh);
        const pts = emblem.map((p) => ({ x: cx + p.x * R * 0.86, y: cy + p.y * R * 0.86 }));
        const lit = cons * 7;
        ctx.strokeStyle = `rgba(40,60,110,${(0.16 * cons).toFixed(3)})`;
        ctx.lineWidth = 1;
        for (let i = 0; i < 7; i++) {
          if (i + 1 > lit) break;
          const a = pts[i];
          const b = pts[(i + 3) % 7];
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
          ctx.stroke();
        }
        pts.forEach((p, i) => {
          if (i > lit) return;
          const tw = 0.6 + 0.4 * Math.sin(T * 1.5 + i);
          ctx.beginPath();
          ctx.arc(p.x, p.y, 2.4 * tw + 1, 0, 6.2832);
          ctx.fillStyle = `rgba(40,64,120,${(0.4 * cons * tw).toFixed(3)})`;
          ctx.fill();
        });
      }
      if (white > 0.01) {
        ctx.fillStyle = `rgba(244,250,255,${(white * 0.6).toFixed(3)})`;
        ctx.fillRect(0, 0, vw, vh);
      }
    }

    const t0 = performance.now();
    let tRef = t0;
    let raf = 0;
    function tick(now: number) {
      const T = ((now - tRef) / 1000) as number;
      const m = mouse;
      m.x += (m.tx - m.x) * 0.045;
      m.y += (m.ty - m.y) * 0.045;

      const push = easeInOut(seg(T, 0, 5)) * 0.09 + easeOut(seg(T, 5, 8)) * 0.16 + seg(T, 15.5, 21) * 0.5;
      const shake = seg(T, 5, 6.4) * (1 - seg(T, 7.4, 8.6));
      const sx = shake ? (Math.random() - 0.5) * 10 * shake : 0;
      const sy = shake ? (Math.random() - 0.5) * 10 * shake : 0;
      const scene = sceneRef.current;
      if (scene) {
        scene.style.transform = `translate3d(${(sx - m.x * 18).toFixed(1)}px,${(sy - m.y * 12).toFixed(1)}px,0) scale(${(1 + push).toFixed(4)}) rotateY(${(m.x * 1.6).toFixed(2)}deg) rotateX(${(-m.y * 1.1).toFixed(2)}deg)`;
      }

      const chamber = chamberRef.current;
      if (chamber) chamber.style.opacity = cl(0.34 + seg(T, 1.2, 4.6) * 0.5 + seg(T, 5, 7) * 0.2 - seg(T, 8, 9.4) * 0.9 + seg(T, 12.2, 16.4) * 0.42).toFixed(3);

      const runeP = seg(T, 1, 3.2);
      runes.forEach((el, i) => {
        const p = cl((runeP * runes.length - i) / 0.9);
        el.style.opacity = (p * (0.55 + 0.45 * Math.sin(T * 1.6 + i))).toFixed(3);
        el.style.filter = `drop-shadow(0 0 ${(10 + p * 22).toFixed(0)}px oklch(0.85 0.13 205 / ${(0.5 * p).toFixed(2)}))`;
      });
      const flowP = seg(T, 1.8, 3.4);
      flows.forEach((el) => {
        el.style.opacity = flowP.toFixed(3);
      });

      const symP = Math.pow(seg(T, 3, 5.2), 0.7);
      syms.forEach((el, i) => {
        const on = symP * 35 > i;
        el.style.opacity = on ? (0.85 + 0.15 * Math.sin(T * 2.4 + i)).toFixed(3) : "0.22";
        el.style.background = on ? "rgba(235,250,255,0.95)" : "transparent";
        el.style.borderColor = on ? "rgba(235,250,255,0.9)" : "rgba(190,215,255,.2)";
        el.style.boxShadow = on ? "0 0 18px oklch(0.9 0.12 200 / 0.9)" : "none";
      });

      const mech = seg(T, 4.2, 5.6);
      const gA = gearARef.current;
      const gB = gearBRef.current;
      if (gA) {
        gA.style.opacity = (mech * 0.8 * (1 - seg(T, 6.6, 8))).toFixed(3);
        gA.style.transform = `rotate(${(mech * 62 + T * 3).toFixed(2)}deg) scale(${(1 + mech * 0.08).toFixed(3)})`;
      }
      if (gB) {
        gB.style.opacity = (mech * 0.9 * (1 - seg(T, 6.6, 8))).toFixed(3);
        gB.style.transform = `rotate(${(-mech * 120 - T * 6).toFixed(2)}deg)`;
      }

      const gather = seg(T, 3.6, 5);
      const openRaw = seg(T, 5, 8.2);
      const open = easeInOut(openRaw);
      const seam = seamRef.current;
      if (seam) {
        seam.style.opacity = cl(gather * 0.9 + openRaw * 0.6).toFixed(3);
        seam.style.transform = `translateX(-50%) scaleX(${(1 + gather * 1.4 + open * 26).toFixed(2)})`;
      }
      const lL = leafLRef.current;
      const lR = leafRRef.current;
      const vib = T > 2.4 && T < 5.2 ? Math.sin(T * 42) * 1.1 * seg(T, 2.4, 4.4) : 0;
      if (lL) lL.style.transform = `translate3d(${(-open * 46 + vib).toFixed(2)}%,0,0) rotateY(${(open * 26).toFixed(2)}deg)`;
      if (lR) lR.style.transform = `translate3d(${(open * 46 - vib).toFixed(2)}%,0,0) rotateY(${(-open * 26).toFixed(2)}deg)`;

      const glow = glowRef.current;
      const rays = raysRef.current;
      const white = whiteRef.current;
      const vig = vigRef.current;
      if (glow) {
        glow.style.opacity = cl(cl(gather * 0.22 + openRaw * 1.1) * (1 - seg(T, 9.4, 13.6) * 0.93)).toFixed(3);
        glow.style.transform = `translate(-50%,-50%) scale(${(1 - seg(T, 10.4, 15) * 0.76).toFixed(3)})`;
      }
      if (rays) {
        rays.style.opacity = cl(seg(T, 5.2, 7.6) * 0.9 * (1 - seg(T, 8.4, 9.6) * 0.55) * (1 - seg(T, 13, 17) * 0.5)).toFixed(3);
        rays.style.transform = `translate(-50%,-50%) scale(${(0.6 + open * 0.7).toFixed(3)})`;
      }
      if (white) white.style.opacity = (seg(T, 7.4, 8.8) * (1 - seg(T, 9.8, 12.9))).toFixed(3);
      if (vig) vig.style.opacity = cl(1 - seg(T, 6.4, 8.6) * 0.92 + seg(T, 11.4, 14.6) * 0.95).toFixed(3);

      const doorWrap = doorWrapRef.current;
      const symbols = symbolsRef.current;
      const fade = 1 - seg(T, 8.4, 9.8);
      if (doorWrap) doorWrap.style.opacity = fade.toFixed(3);
      if (symbols) symbols.style.opacity = (fade * (T > 3 ? 1 : 0.8)).toFixed(3);

      const kick = kickerRef.current;
      if (kick) {
        const p = seg(T, 9.9, 10.8);
        kick.style.opacity = p.toFixed(3);
        kick.style.transform = `translateY(${((1 - p) * 14).toFixed(1)}px)`;
      }
      letters.forEach((el, i) => {
        const p = seg(T, 10.4 + i * 0.075, 11.4 + i * 0.075);
        el.style.opacity = p.toFixed(3);
        el.style.transform = `translateY(${((1 - easeOut(p)) * 22).toFixed(1)}px) scale(${(0.94 + p * 0.06).toFixed(3)})`;
        el.style.filter = `blur(${((1 - p) * 8).toFixed(2)}px)`;
      });
      words.forEach((el, i) => {
        const p = seg(T, 11.5 + i * 0.26, 12.7 + i * 0.26);
        el.style.opacity = p.toFixed(3);
        el.style.transform = `translateY(${((1 - easeOut(p)) * 40).toFixed(1)}px)`;
        el.style.filter = `blur(${((1 - p) * 14).toFixed(2)}px)`;
      });
      const sup = supportRef.current;
      if (sup) {
        const p = seg(T, 12.9, 14);
        sup.style.opacity = (p * 0.95).toFixed(3);
        sup.style.transform = `translateY(${((1 - easeOut(p)) * 18).toFixed(1)}px)`;
      }

      const beyond = beyondRef.current;
      if (beyond) beyond.style.opacity = (seg(T, 13.6, 17.6) * 0.9).toFixed(3);
      const tease = teaseRef.current;
      if (tease) {
        const p = seg(T, 15.4, 17.2);
        tease.style.opacity = (p * 0.85).toFixed(3);
        tease.style.transform = `translateY(${((1 - easeOut(p)) * 16).toFixed(1)}px)`;
      }
      const btns = btnsRef.current;
      if (btns) {
        const p = seg(T, 16.4, 17.8);
        btns.style.opacity = p.toFixed(3);
        btns.style.transform = `translateY(${((1 - easeOut(p)) * 34).toFixed(1)}px)`;
        btns.style.pointerEvents = p > 0.6 ? "auto" : "none";
      }
      const skip = skipRef.current;
      if (skip) {
        skip.style.opacity = (1 - seg(T, 9, 10.2)).toFixed(3);
        skip.style.pointerEvents = T < 9 ? "auto" : "none";
      }

      const dark = T > 12.1;
      if (darkRef.current !== dark) {
        darkRef.current = dark;
        const c1 = dark ? "rgba(236,240,250,0.72)" : "rgba(20,22,30,0.62)";
        if (kick) kick.style.color = c1;
        if (headRef.current) headRef.current.style.color = dark ? "#E9EEF8" : "#12141C";
        if (titleRef.current) titleRef.current.style.color = dark ? "#F2F6FF" : "#0B0C12";
        if (sup) sup.style.color = dark ? "rgba(236,240,250,0.6)" : "rgba(20,22,30,0.55)";
      }

      drawFx(T);
      raf = requestAnimationFrame(tick);
    }
    raf = requestAnimationFrame(tick);

    function onSkip() {
      tRef = performance.now() - 15600;
    }
    const skipEl = skipRef.current;
    skipEl?.addEventListener("click", onSkip);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("resize", size);
      skipEl?.removeEventListener("click", onSkip);
    };
  }, []);

  function onMagnet(e: React.MouseEvent<HTMLButtonElement>) {
    const el = e.currentTarget;
    const b = el.getBoundingClientRect();
    el.style.setProperty("transform", `translate3d(${((e.clientX - b.left - b.width / 2) * 0.1).toFixed(2)}px,${((e.clientY - b.top - b.height / 2) * 0.16).toFixed(2)}px,0)`);
  }
  function offMagnet(e: React.MouseEvent<HTMLButtonElement>) {
    e.currentTarget.style.setProperty("transform", "translate3d(0,0,0)");
  }

  return (
    <div
      ref={rootRef}
      className={`${sora.variable} ${plexMono.variable}`}
      style={{ position: "fixed", inset: 0, zIndex: 40, overflow: "hidden", background: "#040406", color: "#ECEBF0", fontFamily: "var(--font-sora), system-ui, sans-serif" }}
    >
      <style>{`
        @keyframes en-flow { 0% { transform: translateY(-100%); } 100% { transform: translateY(100%); } }
        @keyframes en-drift { 0% { transform: translate3d(0,0,0); } 50% { transform: translate3d(20px,-14px,0); } 100% { transform: translate3d(0,0,0); } }
        @media (prefers-reduced-motion: reduce) { * { animation-duration: .001ms !important; animation-iteration-count: 1 !important; } }
      `}</style>

      <div ref={camRef} style={{ position: "absolute", inset: 0, perspective: 1200, perspectiveOrigin: "50% 52%", willChange: "transform" }}>
        <div ref={sceneRef} style={{ position: "absolute", inset: 0, transformStyle: "preserve-3d", willChange: "transform" }}>
          <div ref={chamberRef} style={{ position: "absolute", inset: 0, transformStyle: "preserve-3d", opacity: 0.5 }}>
            <div style={{ position: "absolute", left: "50%", bottom: "-6%", width: "340vw", height: "120vh", transform: "translateX(-50%) rotateX(84deg)", transformOrigin: "50% 100%", background: "radial-gradient(60% 70% at 50% 0%, rgba(150,190,255,.14), rgba(4,4,6,0) 66%)", backgroundImage: "repeating-linear-gradient(90deg, rgba(150,190,255,.09) 0 1px, rgba(0,0,0,0) 1px 120px), repeating-linear-gradient(0deg, rgba(150,190,255,.06) 0 1px, rgba(0,0,0,0) 1px 120px)" }} />
            <div style={{ position: "absolute", left: "2%", top: "-10%", width: "15vw", height: "118vh", background: "linear-gradient(180deg,#0C0C13,#07070B)", borderRight: "1px solid rgba(160,190,255,.1)", transform: "translateZ(220px)" }} />
            <div style={{ position: "absolute", right: "2%", top: "-10%", width: "15vw", height: "118vh", background: "linear-gradient(180deg,#0C0C13,#07070B)", borderLeft: "1px solid rgba(160,190,255,.1)", transform: "translateZ(220px)" }} />
            <div style={{ position: "absolute", left: "20%", top: "-14%", width: "7vw", height: "124vh", background: "linear-gradient(180deg,#0A0A10,#06060A)", transform: "translateZ(60px)" }} />
            <div style={{ position: "absolute", right: "20%", top: "-14%", width: "7vw", height: "124vh", background: "linear-gradient(180deg,#0A0A10,#06060A)", transform: "translateZ(60px)" }} />
            <div style={{ position: "absolute", left: 0, right: 0, top: 0, height: "26vh", background: "linear-gradient(180deg,#040406,rgba(4,4,6,0))" }} />
          </div>

          <div ref={doorWrapRef} style={{ position: "absolute", left: "50%", top: "50%", width: "min(96vw,1180px)", height: "340vh", transform: "translate(-50%,-50%)", transformStyle: "preserve-3d", willChange: "transform" }}>
            <DoorLeaf side="left" leafRef={leafLRef} />
            <DoorLeaf side="right" leafRef={leafRRef} />
            <div ref={gearARef} style={{ position: "absolute", left: "50%", top: "50%", width: 520, height: 520, margin: "-260px 0 0 -260px", borderRadius: "50%", border: "1px dashed oklch(0.8 0.14 250 / 0.3)", opacity: 0 }} />
            <div ref={gearBRef} style={{ position: "absolute", left: "50%", top: "50%", width: 300, height: 300, margin: "-150px 0 0 -150px", borderRadius: "50%", border: "1px solid oklch(0.85 0.13 195 / 0.35)", opacity: 0 }} />
            <div ref={seamRef} style={{ position: "absolute", left: "50%", top: 0, width: 6, height: "100%", transform: "translateX(-50%)", background: `linear-gradient(180deg, rgba(255,255,255,0), ${ACCENT} 30%, ${ACCENT} 70%, rgba(255,255,255,0))`, boxShadow: `0 0 40px ${ACCENT}`, opacity: 0 }} />
          </div>

          <div ref={symbolsRef} style={{ position: "absolute", left: "50%", top: "50%", width: "min(88vw,1020px)", height: "min(74vh,700px)", transform: "translate(-50%,-50%)", pointerEvents: "none" }}>
            <SymbolColumn count={12} style={{ position: "absolute", left: -34, top: 0, bottom: 0, display: "flex", flexDirection: "column-reverse", justifyContent: "space-between", alignItems: "center" }} />
            <SymbolColumn count={11} style={{ position: "absolute", left: 0, right: 0, top: -34, display: "flex", justifyContent: "space-between", alignItems: "center" }} />
            <SymbolColumn count={14} style={{ position: "absolute", right: -34, top: 0, bottom: 0, display: "flex", flexDirection: "column", justifyContent: "space-between", alignItems: "center" }} />
          </div>

          <div ref={beyondRef} style={{ position: "absolute", inset: 0, opacity: 0, pointerEvents: "none" }}>
            <div style={{ position: "absolute", left: "18%", top: "52%", width: 180, height: 34, borderRadius: "50%", background: "linear-gradient(180deg, rgba(200,225,255,.3), rgba(140,180,240,.05))", filter: "blur(1px)", animation: "en-drift 26s ease-in-out infinite" }} />
            <div style={{ position: "absolute", left: "22%", top: "46%", width: 56, height: 64, clipPath: "polygon(50% 0,100% 40%,100% 100%,0 100%,0 40%)", background: "linear-gradient(180deg, rgba(210,232,255,.24), rgba(140,180,240,.05))", animation: "en-drift 26s ease-in-out infinite" }} />
            <div style={{ position: "absolute", right: "20%", top: "60%", width: 230, height: 40, borderRadius: "50%", background: "linear-gradient(180deg, rgba(200,225,255,.22), rgba(140,180,240,.04))", filter: "blur(1px)", animation: "en-drift 34s ease-in-out infinite reverse" }} />
            <div style={{ position: "absolute", right: "26%", top: "53%", width: 78, height: 82, clipPath: "polygon(50% 0,100% 34%,100% 100%,0 100%,0 34%)", background: "linear-gradient(180deg, rgba(210,232,255,.2), rgba(140,180,240,.04))", animation: "en-drift 34s ease-in-out infinite reverse" }} />
            <div style={{ position: "absolute", left: "46%", top: "66%", width: 150, height: 26, borderRadius: "50%", background: "linear-gradient(180deg, rgba(200,225,255,.16), rgba(140,180,240,.03))", filter: "blur(2px)", animation: "en-drift 40s ease-in-out infinite" }} />
          </div>
        </div>
      </div>

      <canvas ref={fxRef} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", pointerEvents: "none" }} />

      <div ref={raysRef} style={{ position: "absolute", left: "50%", top: "50%", width: "240vmax", height: "240vmax", transform: "translate(-50%,-50%)", opacity: 0, pointerEvents: "none", background: `repeating-conic-gradient(from 0deg at 50% 50%, ${ACCENT}2b 0deg 1.4deg, rgba(220,245,255,0) 1.4deg 7deg)`, maskImage: "radial-gradient(closest-side, rgba(0,0,0,.95) 4%, rgba(0,0,0,.45) 26%, transparent 62%)", animation: "en-spin 90s linear infinite" }} />

      <div ref={glowRef} style={{ position: "absolute", left: "50%", top: "50%", width: "180vmax", height: "180vmax", transform: "translate(-50%,-50%)", opacity: 0, pointerEvents: "none", background: `radial-gradient(closest-side, rgba(255,255,255,.95), ${ACCENT}cc 12%, ${ACCENT}33 30%, rgba(4,4,6,0) 58%)` }} />

      <div ref={whiteRef} style={{ position: "absolute", inset: 0, opacity: 0, pointerEvents: "none", background: "#F4FAFF" }} />

      <div ref={vigRef} style={{ position: "absolute", inset: 0, pointerEvents: "none", background: "radial-gradient(115% 80% at 50% 50%, rgba(4,4,6,0) 38%, rgba(4,4,6,.9) 100%)" }} />

      <div style={{ position: "absolute", inset: 0, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", pointerEvents: "none", padding: "0 7vw" }}>
        <div ref={kickerRef} style={{ opacity: 0, fontFamily: "var(--font-plex-mono), monospace", fontSize: 11, letterSpacing: ".4em", textTransform: "uppercase", color: "rgba(20,22,30,.62)", marginBottom: 26 }}>
          Chapter Complete
        </div>
        <div ref={headRef} style={{ display: "flex", justifyContent: "center", fontSize: "clamp(30px,4.2vw,60px)", fontWeight: 200, letterSpacing: ".02em", color: "#12141C" }}>
          {CONGRATS_LETTERS.map((l, i) => (
            <span key={i} data-l style={{ opacity: 0 }}>
              {l}
            </span>
          ))}
        </div>
        <div ref={titleRef} style={{ marginTop: 22, display: "flex", flexWrap: "wrap", justifyContent: "center", gap: "0 0.28em", maxWidth: 1100, fontSize: "clamp(34px,6.4vw,104px)", fontWeight: 800, letterSpacing: "-0.045em", lineHeight: 1, color: "#0B0C12", textAlign: "center" }}>
          {TITLE_WORDS.map((w, i) => (
            <span key={i} data-w style={{ opacity: 0 }}>
              {w}
            </span>
          ))}
        </div>
        <div ref={supportRef} style={{ opacity: 0, marginTop: 38, display: "flex", flexWrap: "wrap", justifyContent: "center", gap: "10px 34px", fontFamily: "var(--font-plex-mono), monospace", fontSize: 11.5, letterSpacing: ".24em", textTransform: "uppercase", color: "rgba(20,22,30,.55)" }}>
          {STATS.map((s) => (
            <span key={s}>{s}</span>
          ))}
        </div>
        <div ref={teaseRef} style={{ opacity: 0, marginTop: 64, fontSize: "clamp(15px,1.5vw,20px)", fontWeight: 200, letterSpacing: ".01em", color: "rgba(236,240,250,.72)", textAlign: "center" }}>
          The greatest escapes are yet to come.
        </div>
        <div ref={btnsRef} style={{ opacity: 0, marginTop: 40, display: "flex", gap: 16, flexWrap: "wrap", justifyContent: "center", pointerEvents: "auto" }}>
          <button
            onClick={onReplay}
            onMouseMove={onMagnet}
            onMouseLeave={offMagnet}
            style={{ cursor: "pointer", border: 0, padding: "19px 40px", borderRadius: 999, fontFamily: "var(--font-sora), sans-serif", fontSize: 15, fontWeight: 700, color: "#07060B", background: "linear-gradient(100deg,#FFFFFF, oklch(0.92 0.09 200) 55%, oklch(0.88 0.11 285))", boxShadow: "0 18px 70px rgba(200,230,255,.4)" }}
          >
            Replay Journey
          </button>
          <button
            onClick={onClose}
            onMouseMove={onMagnet}
            onMouseLeave={offMagnet}
            style={{ cursor: "pointer", padding: "18px 34px", borderRadius: 999, fontFamily: "var(--font-sora), sans-serif", fontSize: 15, fontWeight: 500, color: "rgba(240,246,255,.92)", background: "rgba(255,255,255,.06)", border: "1px solid rgba(255,255,255,.2)", backdropFilter: "blur(14px)" }}
          >
            Explore EscapeVerse Again
          </button>
        </div>
      </div>

      <div ref={skipRef} style={{ position: "absolute", right: 26, bottom: 22, fontFamily: "var(--font-plex-mono), monospace", fontSize: 10, letterSpacing: ".26em", textTransform: "uppercase", color: "rgba(236,235,240,.35)", cursor: "pointer" }}>
        Skip →
      </div>
    </div>
  );
}
