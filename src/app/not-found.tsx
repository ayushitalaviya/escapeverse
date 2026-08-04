import Link from "next/link";
import { sora, plexMono } from "@/lib/fonts";

// Ported into the same visual language as the rest of EscapeVerse (dark
// cinematic backdrop, Sora/IBM Plex Mono, cyan/purple accent) rather than
// Next's bare default — a "wrong door" beat that fits the game's own
// escape-room framing instead of a generic error screen. No client-side JS
// needed: every motion here is a plain CSS animation.
export default function NotFound() {
  return (
    <div
      className={`${sora.variable} ${plexMono.variable}`}
      style={{
        position: "fixed", inset: 0, overflow: "hidden", background: "#07070A", color: "#ECEBF0",
        fontFamily: "var(--font-sora), system-ui, sans-serif", display: "flex", alignItems: "center", justifyContent: "center",
      }}
    >
      <style>{`
        @keyframes nf-flicker {
          0%, 100% { opacity: 1; }
          8% { opacity: .82; }
          14% { opacity: 1; }
          41% { opacity: .9; }
          46% { opacity: 1; }
          62% { opacity: .78; }
          68% { opacity: 1; }
        }
        @keyframes nf-drift {
          0% { transform: translate3d(0,0,0); }
          50% { transform: translate3d(14px,-18px,0); }
          100% { transform: translate3d(0,0,0); }
        }
        @keyframes nf-crackGlow {
          0%, 100% { opacity: .55; }
          50% { opacity: 1; }
        }
        @media (prefers-reduced-motion: reduce) {
          * { animation-duration: .001ms !important; animation-iteration-count: 1 !important; }
        }
      `}</style>

      {/* Ambient backdrop — same glow-blob + grid + vignette language used
          throughout the marketing/hub screens, just static (no scroll-tied
          parallax needed for an error page). */}
      <div style={{ position: "absolute", left: "-8%", top: "10%", width: "50vw", height: "50vw", borderRadius: "50%", background: "radial-gradient(circle, oklch(0.42 0.16 285 / 0.35), rgba(7,7,10,0) 66%)", filter: "blur(30px)", animation: "nf-drift 20s ease-in-out infinite" }} />
      <div style={{ position: "absolute", right: "-10%", bottom: "-10%", width: "56vw", height: "56vw", borderRadius: "50%", background: "radial-gradient(circle, oklch(0.5 0.16 20 / 0.28), rgba(7,7,10,0) 66%)", filter: "blur(34px)", animation: "nf-drift 26s ease-in-out infinite reverse" }} />
      <div
        style={{
          position: "absolute", inset: 0, opacity: 0.5,
          backgroundImage: "linear-gradient(rgba(140,170,255,.05) 1px, rgba(0,0,0,0) 1px),linear-gradient(90deg, rgba(140,170,255,.05) 1px, rgba(0,0,0,0) 1px)",
          backgroundSize: "70px 70px",
          maskImage: "radial-gradient(60% 60% at 50% 42%, #000 10%, transparent 75%)",
        }}
      />
      <div style={{ position: "absolute", inset: 0, pointerEvents: "none", background: "radial-gradient(120% 80% at 50% 50%, rgba(7,7,10,0) 40%, rgba(7,7,10,.92) 100%)" }} />

      <div style={{ position: "relative", zIndex: 2, display: "flex", flexDirection: "column", alignItems: "center", textAlign: "center", padding: "0 6vw", maxWidth: 720 }}>
        {/* A door left ajar — the game's usual "door opens onto the next
            chapter" motif, inverted: cracked open onto nothing. */}
        <div style={{ position: "relative", width: 190, height: 240, marginBottom: 40 }}>
          <div style={{ position: "absolute", inset: 0, borderRadius: "50%", background: "radial-gradient(closest-side, oklch(0.55 0.16 20 / 0.4), rgba(7,7,10,0) 72%)", filter: "blur(18px)" }} />
          <div style={{ position: "absolute", left: 0, top: 0, width: "48%", height: "100%", transformOrigin: "left center", transform: "rotateY(18deg)", background: "linear-gradient(100deg,#17131A,#0A0810)", border: "1px solid oklch(0.6 0.15 20 / 0.4)", boxShadow: "0 0 40px oklch(0.5 0.15 20 / 0.25)" }} />
          <div style={{ position: "absolute", right: 0, top: 0, width: "48%", height: "100%", transformOrigin: "right center", transform: "rotateY(-22deg)", background: "linear-gradient(260deg,#17131A,#0A0810)", border: "1px solid oklch(0.6 0.13 250 / 0.35)", boxShadow: "0 0 40px oklch(0.5 0.13 250 / 0.2)" }} />
          <div style={{ position: "absolute", left: "50%", top: "6%", bottom: "6%", width: 2, transform: "translateX(-50%)", background: "linear-gradient(180deg, rgba(255,255,255,0), oklch(0.75 0.18 40 / 0.85) 45%, oklch(0.7 0.16 20 / 0.6) 55%, rgba(255,255,255,0))", boxShadow: "0 0 24px oklch(0.7 0.18 30 / 0.7)", animation: "nf-crackGlow 3.4s ease-in-out infinite" }} />
        </div>

        <div style={{ fontFamily: "var(--font-plex-mono), monospace", fontSize: 11, letterSpacing: ".34em", textTransform: "uppercase", color: "oklch(0.72 0.16 30)" }}>
          Error · Chamber Not Found
        </div>

        <div
          style={{
            marginTop: 18, fontSize: "clamp(72px,14vw,132px)", fontWeight: 800, letterSpacing: "-0.04em", lineHeight: 1,
            background: "linear-gradient(112deg, #FFFFFF 10%, oklch(0.78 0.16 30) 50%, oklch(0.68 0.18 300) 96%)",
            WebkitBackgroundClip: "text", backgroundClip: "text", color: "transparent",
            filter: "drop-shadow(0 0 40px oklch(0.55 0.18 20 / 0.4))",
            animation: "nf-flicker 6s ease-in-out infinite",
          }}
        >
          404
        </div>

        <h1 style={{ margin: "18px 0 0", fontSize: "clamp(22px,3vw,32px)", fontWeight: 700, letterSpacing: "-0.02em" }}>
          This Door Leads Nowhere
        </h1>
        <p style={{ margin: "16px 0 0", fontSize: 15.5, fontWeight: 200, lineHeight: 1.65, color: "rgba(236,235,240,.62)" }}>
          Every world in EscapeVerse has its place in the corridor. This one doesn&apos;t — whatever you were looking for isn&apos;t behind this door, and the room beyond it was never built.
        </p>

        <div style={{ marginTop: 40, display: "flex", alignItems: "center", gap: 16, flexWrap: "wrap", justifyContent: "center" }}>
          <Link
            href="/"
            style={{
              cursor: "pointer", border: 0, padding: "17px 34px", borderRadius: 999, fontFamily: "var(--font-sora), sans-serif",
              fontSize: 14.5, fontWeight: 700, letterSpacing: "-0.01em", color: "#07060B",
              background: "linear-gradient(100deg, oklch(0.88 0.14 195), oklch(0.8 0.13 250) 55%, oklch(0.78 0.16 300))",
              boxShadow: "0 0 0 1px rgba(255,255,255,.2) inset, 0 16px 50px oklch(0.6 0.18 250 / 0.4)",
            }}
          >
            Return to EscapeVerse
          </Link>
          <Link
            href="/levels"
            style={{
              cursor: "pointer", padding: "16px 30px", borderRadius: 999, fontFamily: "var(--font-sora), sans-serif",
              fontSize: 14.5, fontWeight: 500, color: "rgba(236,235,240,.9)", background: "rgba(255,255,255,.035)",
              border: "1px solid rgba(255,255,255,.14)",
            }}
          >
            Back to the Hub
          </Link>
        </div>

        <div style={{ marginTop: 46, fontFamily: "var(--font-plex-mono), monospace", fontSize: 10.5, letterSpacing: ".18em", color: "rgba(236,235,240,.32)" }}>
          › 404 — path not found in this campaign
        </div>
      </div>
    </div>
  );
}
