"use client";

import { useMemo } from "react";
import { motion } from "framer-motion";

// Deterministic starfield — index-derived positions, not Math.random, so
// server and client render identical markup on first paint.
export function Starfield() {
  const stars = useMemo(
    () =>
      Array.from({ length: 60 }, (_, i) => ({
        key: i,
        left: (i * 37) % 100,
        top: (i * 53) % 100,
        size: 1 + (i % 3),
        delay: (i % 10) * 0.4,
      })),
    [],
  );
  return (
    <div aria-hidden className="fixed inset-0 -z-20 overflow-hidden bg-gradient-to-b from-[#0a0b1a] via-[#0d0a1f] to-black">
      {stars.map((s) => (
        <motion.span
          key={s.key}
          className="absolute rounded-full bg-white"
          style={{ left: `${s.left}%`, top: `${s.top}%`, width: s.size, height: s.size }}
          animate={{ opacity: [0.15, 0.9, 0.15] }}
          transition={{ duration: 3 + (s.key % 4), delay: s.delay, repeat: Infinity, ease: "easeInOut" }}
        />
      ))}
      <div className="absolute left-1/2 top-0 h-[40rem] w-[40rem] -translate-x-1/2 rounded-full bg-cyan-500/10 blur-[120px]" />
    </div>
  );
}
