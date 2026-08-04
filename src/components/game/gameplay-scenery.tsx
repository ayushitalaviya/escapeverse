"use client";

import { CSSProperties, useEffect, useRef } from "react";
import type { FxMode } from "@/lib/game/scene-visuals";

type Layer = { style: CSSProperties; dataP?: number; children?: React.ReactNode };

// Ported verbatim from "EscapeVerse Gameplay.dc.html"'s 7 `data-env` blocks
// (one per real scene, same order as SCENES in campaign-levels.ts).
const ENVS: Layer[][] = [
  // 0 — Haunted Mansion (fog)
  [
    { style: { position: "absolute", inset: 0, background: "radial-gradient(80% 60% at 50% 18%, rgba(150,170,230,.18), rgba(7,7,10,0) 62%), linear-gradient(180deg,#0A0912,#07070A 60%,#050508)" } },
    { dataP: 0.5, style: { position: "absolute", left: "50%", top: "-6%", width: "38vw", height: "56vh", transform: "translateX(-50%)", background: "linear-gradient(180deg, rgba(200,215,255,.16), rgba(200,215,255,0))", clipPath: "polygon(18% 0,82% 0,96% 100%,4% 100%)", filter: "blur(3px)" } },
    { dataP: 0.3, style: { position: "absolute", left: "8%", top: "8%", width: "16vw", height: "30vh", border: "2px solid rgba(190,205,245,.16)", background: "linear-gradient(150deg, rgba(190,215,255,.14), rgba(190,215,255,.02))", clipPath: "polygon(0 0,100% 0,100% 74%,64% 100%,0 86%)" } },
    { dataP: 0.3, style: { position: "absolute", right: "9%", top: "10%", width: "14vw", height: "26vh", border: "2px solid rgba(190,205,245,.13)", background: "linear-gradient(210deg, rgba(190,215,255,.12), rgba(190,215,255,.02))", clipPath: "polygon(0 0,100% 0,100% 88%,40% 100%,0 70%)" } },
    { style: { position: "absolute", inset: 0, background: "radial-gradient(50% 34% at 50% 8%, rgba(225,235,255,.5), rgba(0,0,0,0) 62%)", animation: "gp-bolt 9s linear infinite" } },
    { dataP: 0.8, style: { position: "absolute", left: "14%", bottom: "16%", width: 110, height: 150, border: "3px solid rgba(120,100,70,.5)", background: "linear-gradient(160deg,#191521,#0C0A11)", animation: "gp-swayS 11s ease-in-out infinite", transformOrigin: "50% 0" } },
    { dataP: 0.8, style: { position: "absolute", right: "15%", bottom: "20%", width: 96, height: 130, border: "3px solid rgba(120,100,70,.42)", background: "linear-gradient(200deg,#171320,#0B0910)", animation: "gp-swayS 14s ease-in-out infinite reverse", transformOrigin: "50% 0" } },
    { dataP: 1.3, style: { position: "absolute", left: "50%", top: "6%", width: 170, height: 24, transform: "translateX(-50%)", borderRadius: "50%", border: "1px solid rgba(210,200,170,.25)", animation: "gp-sway 8s ease-in-out infinite", transformOrigin: "50% -300%" } },
    { dataP: 1.6, style: { position: "absolute", left: "12%", bottom: "9%", width: 12, height: 20, borderRadius: "50% 50% 40% 40%", background: "radial-gradient(circle at 50% 70%,#fff,#FFCB6B 50%,rgba(255,180,80,0) 76%)", animation: "gp-flick 1.6s ease-in-out infinite" } },
    { dataP: 1.6, style: { position: "absolute", right: "11%", bottom: "12%", width: 11, height: 18, borderRadius: "50% 50% 40% 40%", background: "radial-gradient(circle at 50% 70%,#fff,#FFCB6B 50%,rgba(255,180,80,0) 76%)", animation: "gp-flick 2.1s ease-in-out infinite" } },
    { dataP: 0.2, style: { position: "absolute", left: 0, right: 0, bottom: 0, height: "34vh", background: "linear-gradient(180deg, rgba(0,0,0,0), rgba(30,22,14,.5))", backgroundImage: "repeating-linear-gradient(90deg, rgba(160,130,90,.05) 0 2px, rgba(0,0,0,0) 2px 46px)" } },
  ],
  // 1 — Pirate Ship (spray)
  [
    { style: { position: "absolute", inset: 0, background: "linear-gradient(180deg,#1A1020 0%,#3A2030 24%,#7A4230 46%,#2A2438 70%,#0B0A12 100%)" } },
    { dataP: 0.4, style: { position: "absolute", left: "50%", top: "34%", width: "26vh", height: "26vh", transform: "translateX(-50%)", borderRadius: "50%", background: "radial-gradient(circle,#FFD9A0,rgba(255,180,110,.2) 55%,rgba(255,160,90,0) 74%)", filter: "blur(2px)" } },
    { dataP: 0.6, style: { position: "absolute", left: 0, right: 0, bottom: 0, height: "46vh", background: "linear-gradient(180deg, rgba(40,60,90,.6), #0A1020)", animation: "gp-wave 9s ease-in-out infinite" } },
    { dataP: 0.9, style: { position: "absolute", left: "-6%", right: "-6%", bottom: "30vh", height: 2, background: "linear-gradient(90deg,rgba(255,200,140,0),rgba(255,215,170,.55),rgba(255,200,140,0))", animation: "gp-wave 7s ease-in-out infinite" } },
    { dataP: 1.1, style: { position: "absolute", left: "-6%", right: "-6%", bottom: "22vh", height: 3, background: "linear-gradient(90deg,rgba(255,200,140,0),rgba(255,225,190,.4),rgba(255,200,140,0))", animation: "gp-wave 5.5s ease-in-out infinite reverse" } },
    { dataP: 1.4, style: { position: "absolute", left: "-4%", right: "-4%", bottom: 0, height: "22vh", background: "linear-gradient(180deg,#2A1E14,#140E0A)", backgroundImage: "repeating-linear-gradient(90deg, rgba(255,220,180,.06) 0 3px, rgba(0,0,0,0) 3px 52px)", borderTop: "2px solid rgba(255,215,170,.18)" } },
    { dataP: 1.7, style: { position: "absolute", left: "9%", bottom: "20vh", width: 5, height: "34vh", background: "linear-gradient(180deg,rgba(230,220,200,.5),rgba(230,220,200,.1))" } },
    { dataP: 1.7, style: { position: "absolute", left: "6%", top: "22%", width: "16vw", height: "26vh", clipPath: "polygon(100% 0,100% 100%,0 84%)", background: "rgba(245,238,225,.16)", animation: "gp-sway 7s ease-in-out infinite", transformOrigin: "100% 0" } },
    { dataP: 1.9, style: { position: "absolute", right: "12%", bottom: "22vh", width: 26, height: 34, borderRadius: 4, background: "linear-gradient(180deg,rgba(255,220,170,.9),rgba(255,180,110,.4))", boxShadow: "0 0 30px rgba(255,200,130,.7)", animation: "gp-sway 4.2s ease-in-out infinite", transformOrigin: "50% -120%" } },
    { dataP: 0.5, style: { position: "absolute", left: "30%", top: "20%", width: 9, height: 3, borderRadius: "50%", background: "rgba(20,14,10,.7)", animation: "gp-drift 16s ease-in-out infinite" } },
    { dataP: 0.5, style: { position: "absolute", left: "38%", top: "16%", width: 7, height: 2, borderRadius: "50%", background: "rgba(20,14,10,.6)", animation: "gp-drift 21s ease-in-out infinite reverse" } },
  ],
  // 2 — Space Station (zero)
  [
    { style: { position: "absolute", inset: 0, background: "radial-gradient(70% 60% at 26% 26%, rgba(90,70,200,.3), rgba(7,7,10,0) 62%), radial-gradient(60% 50% at 78% 70%, rgba(40,120,200,.24), rgba(7,7,10,0) 62%), #05060C" } },
    { dataP: 0.3, style: { position: "absolute", left: "-14%", bottom: "-34%", width: "70vw", height: "70vw", borderRadius: "50%", background: "radial-gradient(circle at 38% 30%, #2E6FA8, #0E2A46 62%, #061020 100%)", boxShadow: "0 0 120px rgba(70,150,230,.4)" } },
    { dataP: 0.3, style: { position: "absolute", left: "-14%", bottom: "-34%", width: "70vw", height: "70vw", borderRadius: "50%", background: "radial-gradient(circle at 30% 24%, rgba(220,240,255,.35), rgba(220,240,255,0) 40%)" } },
    { dataP: 1.2, style: { position: "absolute", right: "6%", top: "14%", width: "22vw", height: "22vw", borderRadius: "50%", border: "1px solid rgba(190,215,255,.2)", animation: "gp-spin 120s linear infinite" } },
    { dataP: 1.2, style: { position: "absolute", right: "12%", top: "20%", width: 120, height: 40, borderRadius: 8, background: "linear-gradient(120deg,#1B1F2C,#2A3042)", border: "1px solid rgba(190,215,255,.24)", animation: "gp-drift 18s ease-in-out infinite" } },
    {
      dataP: 1.5,
      style: { position: "absolute", left: "8%", top: "18%", width: 190, height: 120, borderRadius: 10, border: "1px solid rgba(140,230,255,.28)", background: "linear-gradient(160deg, rgba(20,40,60,.6), rgba(8,14,24,.6))", overflow: "hidden", backdropFilter: "blur(3px)" },
      children: (
        <>
          <div style={{ position: "absolute", left: 0, right: 0, height: "26%", background: "linear-gradient(180deg,rgba(150,230,255,0),rgba(150,230,255,.16),rgba(150,230,255,0))", animation: "gp-scan 4.4s linear infinite" }} />
          <div style={{ position: "absolute", left: 12, top: 14, right: 12, height: 2, background: "rgba(150,230,255,.4)" }} />
          <div style={{ position: "absolute", left: 12, top: 26, width: "56%", height: 2, background: "rgba(150,230,255,.25)" }} />
          <div style={{ position: "absolute", left: 12, top: 38, width: "34%", height: 2, background: "rgba(150,230,255,.25)" }} />
        </>
      ),
    },
    { dataP: 1.8, style: { position: "absolute", left: "24%", bottom: "16%", width: 52, height: 16, borderRadius: 4, background: "linear-gradient(90deg,#232838,#39405A)", animation: "gp-drift 13s ease-in-out infinite" } },
    { dataP: 0.8, style: { position: "absolute", left: 0, right: 0, top: 0, height: "14vh", background: "linear-gradient(180deg,rgba(10,14,26,.9),rgba(10,14,26,0))" } },
  ],
  // 3 — Jungle Adventure (fireflies)
  [
    { style: { position: "absolute", inset: 0, background: "radial-gradient(70% 60% at 62% 12%, rgba(230,240,180,.24), rgba(6,12,8,0) 60%), linear-gradient(180deg,#0B160F,#071009 62%,#050B07)" } },
    { dataP: 0.45, style: { position: "absolute", left: "56%", top: "-8%", width: "26vw", height: "70vh", transform: "rotate(9deg)", background: "linear-gradient(180deg, rgba(255,250,200,.2), rgba(255,250,200,0))", filter: "blur(6px)" } },
    { dataP: 0.7, style: { position: "absolute", left: "6%", top: "12%", width: "22vw", height: "64vh", background: "linear-gradient(180deg,#0F2216,#08130C)", clipPath: "polygon(28% 0,72% 6%,100% 100%,0 100%)" } },
    { dataP: 0.7, style: { position: "absolute", right: "4%", top: "6%", width: "24vw", height: "70vh", background: "linear-gradient(180deg,#102518,#08130C)", clipPath: "polygon(24% 0,80% 8%,100% 100%,0 100%)" } },
    { dataP: 1.1, style: { position: "absolute", left: "34%", bottom: 0, width: "32vw", height: "34vh", background: "linear-gradient(180deg,#2A2A22,#141410)", clipPath: "polygon(6% 0,94% 0,100% 100%,0 100%)", borderTop: "2px solid rgba(230,220,170,.16)" } },
    { dataP: 1.4, style: { position: "absolute", right: "22%", top: "8%", width: "5vw", height: "52vh", background: "linear-gradient(180deg, rgba(200,240,255,.5), rgba(160,220,255,.06))", filter: "blur(1px)" } },
    { dataP: 1.4, style: { position: "absolute", right: "20%", bottom: "24vh", width: "9vw", height: "5vh", borderRadius: "50%", background: "radial-gradient(closest-side, rgba(220,245,255,.4), rgba(220,245,255,0))", filter: "blur(3px)", animation: "gp-breathe 4s ease-in-out infinite" } },
    { dataP: 1.7, style: { position: "absolute", left: "20%", top: "16%", width: 2, height: "30vh", background: "linear-gradient(180deg,rgba(120,200,120,.4),rgba(120,200,120,0))", animation: "gp-sway 12s ease-in-out infinite", transformOrigin: "50% 0" } },
    { dataP: 1.7, style: { position: "absolute", right: "34%", top: "10%", width: 2, height: "24vh", background: "linear-gradient(180deg,rgba(120,200,120,.35),rgba(120,200,120,0))", animation: "gp-sway 15s ease-in-out infinite reverse", transformOrigin: "50% 0" } },
    { dataP: 0.2, style: { position: "absolute", left: 0, right: 0, bottom: 0, height: "26vh", background: "linear-gradient(180deg,rgba(0,0,0,0),rgba(6,16,10,.8))" } },
  ],
  // 4 — Cyber City (rain)
  [
    { style: { position: "absolute", inset: 0, background: "radial-gradient(60% 50% at 22% 74%, rgba(255,60,180,.22), rgba(6,6,14,0) 60%), radial-gradient(60% 50% at 80% 30%, rgba(50,150,255,.24), rgba(6,6,14,0) 62%), linear-gradient(180deg,#08080F,#0A0714 70%,#06050B)" } },
    { dataP: 0.5, style: { position: "absolute", left: "4%", bottom: 0, width: "12vw", height: "64vh", background: "linear-gradient(180deg,#0E1020,#07080F)", borderTop: "2px solid rgba(120,200,255,.25)", boxShadow: "0 0 60px rgba(60,140,255,.15)" } },
    { dataP: 0.5, style: { position: "absolute", left: "19%", bottom: 0, width: "9vw", height: "48vh", background: "linear-gradient(180deg,#0C0E1C,#07080F)", borderTop: "2px solid rgba(255,90,200,.3)" } },
    { dataP: 0.7, style: { position: "absolute", right: "6%", bottom: 0, width: "14vw", height: "72vh", background: "linear-gradient(180deg,#0D0F1E,#07080F)", borderTop: "2px solid rgba(180,120,255,.3)" } },
    { dataP: 0.9, style: { position: "absolute", right: "24%", bottom: 0, width: "8vw", height: "40vh", background: "linear-gradient(180deg,#0B0D19,#07080F)", borderTop: "2px solid rgba(120,255,230,.24)" } },
    {
      dataP: 1.3,
      style: { position: "absolute", left: "26%", top: "16%", width: "24vw", height: "9vh", overflow: "hidden", border: "1px solid rgba(255,90,200,.3)", background: "rgba(20,6,26,.5)", backdropFilter: "blur(3px)" },
      children: (
        <div style={{ position: "absolute", top: "50%", left: 0, transform: "translateY(-50%)", whiteSpace: "nowrap", fontFamily: "'IBM Plex Mono',monospace", fontSize: 15, letterSpacing: ".3em", color: "rgba(255,140,220,.85)", animation: "gp-marq 18s linear infinite" }}>
          ESCAPEVERSE · SECTOR 07 · NIGHT MARKET OPEN · ESCAPEVERSE · SECTOR 07 · NIGHT MARKET OPEN ·{" "}
        </div>
      ),
    },
    { dataP: 1.6, style: { position: "absolute", left: "44%", top: "30%", width: "16vw", height: "26vh", border: "1px solid rgba(120,220,255,.35)", background: "linear-gradient(160deg, rgba(30,90,140,.24), rgba(10,20,40,.2))", animation: "gp-glitch 6s linear infinite", backdropFilter: "blur(2px)" } },
    { dataP: 1.9, style: { position: "absolute", left: "12%", top: "24%", width: 9, height: 9, borderRadius: "50%", background: "#7FE9FF", boxShadow: "0 0 18px #7FE9FF", animation: "gp-drift 9s ease-in-out infinite" } },
    { dataP: 0.2, style: { position: "absolute", left: 0, right: 0, bottom: 0, height: "22vh", background: "linear-gradient(180deg,rgba(0,0,0,0),rgba(8,8,18,.85))" } },
  ],
  // 5 — Detective Mystery (smoke)
  [
    { style: { position: "absolute", inset: 0, background: "radial-gradient(50% 40% at 62% 22%, rgba(255,205,130,.2), rgba(10,8,6,0) 60%), linear-gradient(180deg,#0D0B08,#0A0806 60%,#070605)" } },
    { dataP: 0.4, style: { position: "absolute", right: "6%", top: "8%", width: "24vw", height: "44vh", background: "linear-gradient(160deg, rgba(150,175,210,.16), rgba(150,175,210,.03))", border: "6px solid rgba(60,48,34,.7)", backgroundImage: "repeating-linear-gradient(90deg, rgba(40,32,22,.9) 0 5px, rgba(0,0,0,0) 5px 46px)" } },
    {
      dataP: 1.2,
      style: { position: "absolute", left: "6%", top: "12%", width: "26vw", height: "52vh", background: "linear-gradient(170deg, rgba(46,36,26,.75), rgba(22,18,13,.75))", border: "1px solid rgba(220,190,140,.14)" },
      children: (
        <>
          <div style={{ position: "absolute", left: "12%", top: "14%", width: "26%", height: "22%", background: "rgba(220,215,200,.14)", border: "1px solid rgba(220,215,200,.2)", transform: "rotate(-3deg)" }} />
          <div style={{ position: "absolute", right: "14%", top: "20%", width: "24%", height: "20%", background: "rgba(220,215,200,.1)", border: "1px solid rgba(220,215,200,.16)", transform: "rotate(4deg)" }} />
          <div style={{ position: "absolute", left: "16%", bottom: "22%", width: "30%", height: "24%", background: "rgba(220,215,200,.09)", border: "1px solid rgba(220,215,200,.14)", transform: "rotate(2deg)" }} />
          <div style={{ position: "absolute", left: "24%", top: "34%", width: "44%", height: 1, background: "rgba(220,80,60,.5)", transform: "rotate(12deg)" }} />
          <div style={{ position: "absolute", left: "22%", top: "52%", width: "40%", height: 1, background: "rgba(220,80,60,.4)", transform: "rotate(-9deg)" }} />
        </>
      ),
    },
    { dataP: 1.6, style: { position: "absolute", left: "50%", top: "4%", width: 130, height: 40, transform: "translateX(-50%)", borderRadius: "0 0 70px 70px", background: "linear-gradient(180deg,#3A2E20,#1A140E)", boxShadow: "0 26px 90px rgba(255,200,130,.32)" } },
    { dataP: 1.6, style: { position: "absolute", left: "50%", top: "12%", width: 220, height: 200, transform: "translateX(-50%)", background: "radial-gradient(closest-side, rgba(255,210,140,.22), rgba(255,210,140,0))", filter: "blur(6px)", animation: "gp-breathe 6s ease-in-out infinite" } },
    { dataP: 1.9, style: { position: "absolute", right: "16%", bottom: "16%", width: 60, height: 60, borderRadius: "50%", border: "1px solid rgba(220,200,170,.3)", animation: "gp-spin 3.2s linear infinite" } },
    { dataP: 0.2, style: { position: "absolute", left: 0, right: 0, bottom: 0, height: "30vh", background: "linear-gradient(180deg,rgba(0,0,0,0),rgba(12,9,6,.9))" } },
  ],
  // 6 — Time Travel (fragments)
  [
    { style: { position: "absolute", inset: 0, background: "radial-gradient(60% 50% at 50% 46%, rgba(150,120,255,.24), rgba(6,6,12,0) 62%), linear-gradient(180deg,#08070E,#0A0812 55%,#06060B)" } },
    { dataP: 0.4, style: { position: "absolute", left: "8%", bottom: "6%", width: "22vw", height: "30vh", background: "linear-gradient(180deg, rgba(210,195,160,.16), rgba(210,195,160,.02))", clipPath: "polygon(0 22%,18% 0,42% 20%,64% 4%,88% 24%,100% 18%,100% 100%,0 100%)" } },
    { dataP: 0.8, style: { position: "absolute", right: "6%", bottom: "8%", width: "24vw", height: "42vh", background: "linear-gradient(180deg, rgba(150,200,255,.14), rgba(150,200,255,.02))", clipPath: "polygon(0 42%,14% 30%,26% 46%,40% 12%,56% 40%,72% 18%,86% 44%,100% 34%,100% 100%,0 100%)" } },
    { dataP: 1.3, style: { position: "absolute", left: "50%", top: "50%", width: "44vh", height: "44vh", transform: "translate(-50%,-50%)", borderRadius: "50%", border: "1px dashed rgba(200,190,255,.28)", animation: "gp-spin 44s linear infinite" } },
    { dataP: 1.3, style: { position: "absolute", left: "50%", top: "50%", width: "28vh", height: "28vh", transform: "translate(-50%,-50%)", borderRadius: "50%", border: "1px solid rgba(200,190,255,.2)", animation: "gp-spinRev 30s linear infinite" } },
    { dataP: 1.7, style: { position: "absolute", left: "22%", top: "22%", width: "9vw", height: "9vw", border: "1px solid rgba(220,210,255,.3)", transform: "rotate(24deg)", animation: "gp-drift 18s ease-in-out infinite" } },
    { dataP: 1.7, style: { position: "absolute", right: "20%", top: "30%", width: "6vw", height: "6vw", borderRadius: "50%", border: "1px solid rgba(200,235,255,.28)", animation: "gp-drift 22s ease-in-out infinite reverse" } },
    { dataP: 1.9, style: { position: "absolute", left: "38%", bottom: "14%", width: 2, height: "24vh", background: "linear-gradient(180deg,rgba(230,220,255,.5),rgba(230,220,255,0))", transform: "rotate(8deg)", animation: "gp-glitch 7s linear infinite" } },
    { dataP: 0.2, style: { position: "absolute", left: 0, right: 0, bottom: 0, height: "24vh", background: "linear-gradient(180deg,rgba(0,0,0,0),rgba(7,7,14,.85))" } },
  ],
];

function useParallax(rootRef: React.RefObject<HTMLDivElement | null>) {
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) return;
    const mouse = { x: 0, y: 0, tx: 0, ty: 0 };
    const onMove = (e: MouseEvent) => {
      mouse.tx = (e.clientX / window.innerWidth) * 2 - 1;
      mouse.ty = (e.clientY / window.innerHeight) * 2 - 1;
    };
    window.addEventListener("mousemove", onMove, { passive: true });
    let raf = 0;
    const tick = () => {
      mouse.x += (mouse.tx - mouse.x) * 0.05;
      mouse.y += (mouse.ty - mouse.y) * 0.05;
      root.querySelectorAll<HTMLElement>("[data-p]").forEach((el) => {
        const d = parseFloat(el.getAttribute("data-p") || "0") || 0;
        el.style.translate = `${(-mouse.x * 26 * d).toFixed(2)}px ${(-mouse.y * 16 * d).toFixed(2)}px`;
      });
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => {
      window.removeEventListener("mousemove", onMove);
      cancelAnimationFrame(raf);
    };
  }, [rootRef]);
}

export function GameplayBackground({ envIndex }: { envIndex: number }) {
  const rootRef = useRef<HTMLDivElement | null>(null);
  useParallax(rootRef);

  return (
    <div ref={rootRef} style={{ position: "absolute", inset: "-4%", willChange: "transform" }}>
      {ENVS.map((layers, i) => (
        <div
          key={i}
          style={{ position: "absolute", inset: 0, opacity: i === envIndex ? 1 : 0, transition: "opacity 1.1s ease", pointerEvents: "none" }}
        >
          {layers.map((layer, j) => (
            <div key={j} data-p={layer.dataP} style={layer.style}>
              {layer.children}
            </div>
          ))}
        </div>
      ))}
      <div
        style={{
          position: "absolute",
          inset: 0,
          pointerEvents: "none",
          background: "radial-gradient(120% 84% at 50% 46%, rgba(5,5,9,0) 34%, rgba(5,5,9,.88) 100%)",
        }}
      />
    </div>
  );
}

// Ported from the design's drawFx()/initParts() — a canvas particle system
// whose behavior is driven by the scene's `mode`.
type Particle = { x: number; y: number; d: number; s: number; ph: number; vx: number; vy: number };

export function GameplayFx({ mode, accent }: { mode: FxMode; accent: string }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const modeRef = useRef(mode);
  const accentRef = useRef(accent);
  useEffect(() => {
    modeRef.current = mode;
    accentRef.current = accent;
  }, [mode, accent]);

  const particlesRef = useRef<Particle[]>([]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const n = window.innerWidth < 800 ? 90 : 180;
    particlesRef.current = Array.from({ length: n }, () => ({
      x: Math.random(),
      y: Math.random(),
      d: 0.2 + Math.random() * 0.95,
      s: 0.6 + Math.random() * 2.2,
      ph: Math.random() * 6.28,
      vx: (Math.random() - 0.5) * 0.0006,
      vy: (Math.random() - 0.5) * 0.0006,
    }));
    const particles = particlesRef.current;
    let vw = 0;
    let vh = 0;
    let mx = 0;
    let my = 0;

    const size = () => {
      const dpr = Math.min(1.6, window.devicePixelRatio || 1);
      const b = canvas.getBoundingClientRect();
      canvas.width = Math.round(b.width * dpr);
      canvas.height = Math.round(b.height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      vw = b.width;
      vh = b.height;
      mx = vw / 2;
      my = vh / 2;
    };
    size();
    window.addEventListener("resize", size);

    const onMove = (e: MouseEvent) => {
      mx = e.clientX;
      my = e.clientY;
    };
    window.addEventListener("mousemove", onMove, { passive: true });

    let raf = 0;
    const t0 = performance.now();

    const draw = (now: number) => {
      const t = now - t0;
      const mode = modeRef.current;
      const accent = accentRef.current;
      ctx.clearRect(0, 0, vw, vh);
      const cx = vw / 2;

      if (mode === "fog" || mode === "smoke") {
        for (let k = 0; k < 4; k++) {
          const fx = vw * (0.16 + k * 0.24) + Math.sin(t * 0.00013 + k) * 120 - (mx - cx) * 0.05 * (k + 1);
          const fy = vh * (mode === "fog" ? 0.78 : 0.3) + Math.cos(t * 0.0001 + k) * 40;
          const rad = vh * (mode === "fog" ? 0.5 : 0.34);
          const grd = ctx.createRadialGradient(fx, fy, 0, fx, fy, rad);
          grd.addColorStop(0, mode === "fog" ? "rgba(170,185,225,0.075)" : "rgba(220,205,180,0.05)");
          grd.addColorStop(1, "rgba(0,0,0,0)");
          ctx.fillStyle = grd;
          ctx.fillRect(0, 0, vw, vh);
        }
      }
      if (mode === "rain") {
        ctx.strokeStyle = "rgba(190,220,255,0.22)";
        ctx.lineWidth = 1;
        for (let i = 0; i < 130; i++) {
          const p = particles[i % particles.length];
          const x = ((p.x + t * 0.00004 * (1 + p.d)) % 1) * vw;
          const y = ((p.y + t * 0.0009 * (0.5 + p.d)) % 1) * vh;
          ctx.beginPath();
          ctx.moveTo(x, y);
          ctx.lineTo(x - 5, y + 24 * (0.5 + p.d));
          ctx.stroke();
        }
      }

      for (const p of particles) {
        let px: number;
        let py: number;
        let size = p.s * (0.4 + p.d);
        let alpha = 0.06 + p.d * 0.3;
        let col = "210,225,255";
        if (mode === "zero") {
          p.x += p.vx * 0.6;
          p.y += p.vy * 0.6;
        } else if (mode === "fireflies") {
          p.x += Math.sin(t * 0.0004 + p.ph) * 0.00035;
          p.y += Math.cos(t * 0.0003 + p.ph) * 0.00035;
        } else {
          p.y -= 0.00016 * (0.4 + p.d) * (mode === "spray" ? 1.6 : 1);
          p.x += p.vx * 0.3;
        }
        if (p.y < -0.05) p.y = 1.05;
        if (p.y > 1.05) p.y = -0.05;
        if (p.x < -0.05) p.x = 1.05;
        if (p.x > 1.05) p.x = -0.05;
        px = p.x * vw;
        py = p.y * vh;
        const dx = px - mx;
        const dy = py - my;
        const dist = Math.sqrt(dx * dx + dy * dy) || 1;
        if (dist < 220) {
          const push = (1 - dist / 220) * 46 * p.d;
          px += (dx / dist) * push;
          py += (dy / dist) * push;
        }
        if (mode === "fireflies") {
          col = "190,255,150";
          alpha *= 0.5 + 0.5 * Math.sin(t * 0.002 + p.ph * 3);
          size *= 1.2;
        }
        if (mode === "spray") col = "255,225,190";
        if (mode === "rain") {
          col = "190,220,255";
          alpha *= 0.5;
        }
        if (mode === "fragments") col = "215,205,255";
        if (mode === "smoke") {
          col = "235,225,205";
          alpha *= 0.7;
        }
        const tw = 0.5 + 0.5 * Math.sin(t * 0.0014 + p.ph);
        ctx.fillStyle = `rgba(${col},${(alpha * tw).toFixed(3)})`;
        if (mode === "fragments" && p.d > 0.7) {
          ctx.save();
          ctx.translate(px, py);
          ctx.rotate(t * 0.0004 + p.ph);
          ctx.fillRect(-size, -size * 0.35, size * 2, size * 0.7);
          ctx.restore();
        } else {
          ctx.beginPath();
          ctx.arc(px, py, size, 0, 6.2832);
          ctx.fill();
        }
        if (p.d > 0.9 && (mode === "fireflies" || mode === "zero" || mode === "fragments")) {
          ctx.fillStyle = `rgba(${col},${(alpha * 0.16).toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(px, py, size * 7, 0, 6.2832);
          ctx.fill();
        }
      }
      void accent;
      raf = requestAnimationFrame(draw);
    };
    if (!reduced) raf = requestAnimationFrame(draw);

    return () => {
      window.removeEventListener("resize", size);
      window.removeEventListener("mousemove", onMove);
      cancelAnimationFrame(raf);
    };
  }, []);

  return <canvas ref={canvasRef} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", pointerEvents: "none" }} />;
}
