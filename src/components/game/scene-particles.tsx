"use client";

import { useMemo } from "react";
import { motion } from "framer-motion";

type ParticleKind = "soft" | "glow";

// "soft" = big, blurred, low-opacity — smoke, mist, fog.
// "glow" = small, bright dot — sparks, fireflies, embers, energy motes.
const PARTICLE_CONFIG: Record<number, { kind: ParticleKind; color: string }> = {
  1: { kind: "soft", color: "#cbd5e1" }, // Haunted Mansion: drifting smoke
  2: { kind: "soft", color: "#e0f2fe" }, // Pirate Ship: sea mist
  3: { kind: "glow", color: "#7dd3fc" }, // Space Station: floating dust motes
  4: { kind: "glow", color: "#fde68a" }, // Jungle Adventure: fireflies
  5: { kind: "glow", color: "#5eead4" }, // Cyber City: rising particles
  6: { kind: "soft", color: "#d4a373" }, // Detective Mystery: noir fog
  7: { kind: "glow", color: "#e9d5ff" }, // Time Travel: energy motes
};

// Continuous, slow, looping — new particles keep drifting up and fading for
// as long as the scene is on screen, staggered so they never all appear or
// vanish in sync. Positions/timings derived from index (not Math.random) to
// avoid an SSR/client hydration mismatch.
export function SceneParticles({ sceneId }: { sceneId: number }) {
  const config = PARTICLE_CONFIG[sceneId];

  const particles = useMemo(() => {
    const count = 12;
    return Array.from({ length: count }, (_, i) => ({
      key: i,
      left: (i * 43) % 100,
      delay: (i % 7) * 1.6,
      duration: 11 + (i % 5) * 3,
      size: config?.kind === "soft" ? 50 + (i % 4) * 24 : 3 + (i % 3) * 2.5,
    }));
  }, [config?.kind]);

  if (!config) return null;

  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
      {particles.map((p) => (
        <motion.span
          key={p.key}
          className="absolute rounded-full"
          style={{
            left: `${p.left}%`,
            bottom: "-10%",
            width: p.size,
            height: p.size,
            backgroundColor: config.color,
            filter: config.kind === "soft" ? "blur(14px)" : "blur(1px)",
          }}
          initial={{ opacity: 0, y: 0 }}
          animate={{
            y: ["0vh", "-115vh"],
            opacity: config.kind === "soft" ? [0, 0.16, 0] : [0, 0.7, 0],
          }}
          transition={{ duration: p.duration, delay: p.delay, repeat: Infinity, ease: "linear" }}
        />
      ))}
    </div>
  );
}
