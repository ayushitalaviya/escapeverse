"use client";

import { useMemo } from "react";
import { motion } from "framer-motion";

// Positions/timings are derived from the index (not Math.random) so the
// server-rendered markup matches the client's first render exactly — using
// real randomness here would cause a hydration mismatch on every load.
export function FloatingEmojis({ emojis }: { emojis: string[] }) {
  const items = useMemo(() => {
    const count = 14;
    return Array.from({ length: count }, (_, i) => {
      const emoji = emojis[i % emojis.length];
      const left = (i * 71) % 100;
      const delay = (i % 7) * 0.9;
      const duration = 10 + (i % 5) * 2;
      const size = 1.25 + (i % 3) * 0.5;
      return { key: i, emoji, left, delay, duration, size };
    });
  }, [emojis]);

  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
      {items.map((item) => (
        <motion.span
          key={item.key}
          className="absolute select-none opacity-15"
          style={{ left: `${item.left}%`, fontSize: `${item.size}rem`, top: "100%" }}
          animate={{ top: ["105%", "-15%"], rotate: [0, 15, -15, 0] }}
          transition={{
            duration: item.duration,
            delay: item.delay,
            repeat: Infinity,
            ease: "linear",
          }}
        >
          {item.emoji}
        </motion.span>
      ))}
    </div>
  );
}
