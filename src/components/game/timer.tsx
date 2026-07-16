"use client";

import { useEffect, useState } from "react";

export function Timer({ secondsRemaining, label }: { secondsRemaining: number; label: string }) {
  const [prevSecondsRemaining, setPrevSecondsRemaining] = useState(secondsRemaining);
  const [display, setDisplay] = useState(secondsRemaining);

  // Resync whenever the server sends a fresh value (after any action).
  // Adjusted during render, per React's guidance for deriving state from a
  // changed prop — avoids the extra render an effect-based reset would cause.
  if (secondsRemaining !== prevSecondsRemaining) {
    setPrevSecondsRemaining(secondsRemaining);
    setDisplay(secondsRemaining);
  }

  // Tick down locally in between actions so the countdown feels live.
  useEffect(() => {
    const interval = setInterval(() => setDisplay((s) => Math.max(0, s - 1)), 1000);
    return () => clearInterval(interval);
  }, []);

  const mins = Math.floor(display / 60);
  const secs = display % 60;
  const urgent = display <= 60;

  return (
    <div className="flex flex-col items-end">
      <span className="text-xs uppercase tracking-widest text-muted-foreground">{label}</span>
      <span
        className={`font-mono text-3xl tabular-nums ${urgent ? "text-red-400" : "text-cyan-300"}`}
      >
        {String(mins).padStart(2, "0")}:{String(secs).padStart(2, "0")}
      </span>
    </div>
  );
}
