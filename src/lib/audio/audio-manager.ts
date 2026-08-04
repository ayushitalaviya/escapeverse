"use client";

import { useEffect, useRef } from "react";
import { playChime, playThud, type Stoppable } from "./synth";
import { buildAmbience } from "./scene-ambience";

const BASE_VOLUME = 1;

let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let muted = false;
let resumeListenerAttached = false;

function getContext(): { ctx: AudioContext; master: GainNode } | null {
  if (typeof window === "undefined") return null;
  if (!ctx) {
    const Ctor = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    ctx = new Ctor();
    master = ctx.createGain();
    master.gain.value = muted ? 0 : BASE_VOLUME;
    master.connect(ctx.destination);
  }
  if (!resumeListenerAttached) {
    resumeListenerAttached = true;
    const resume = () => {
      ctx?.resume();
      document.removeEventListener("click", resume);
      document.removeEventListener("keydown", resume);
    };
    document.addEventListener("click", resume);
    document.addEventListener("keydown", resume);
  }
  return { ctx, master: master! };
}

export function setAudioMuted(next: boolean) {
  muted = next;
  if (master && ctx) {
    const now = ctx.currentTime;
    master.gain.cancelScheduledValues(now);
    master.gain.linearRampToValueAtTime(next ? 0 : BASE_VOLUME, now + 0.15);
  }
}

export function playCorrectSound() {
  const g = getContext();
  if (!g) return;
  playChime(g.ctx, g.master, [523.25, 659.25, 783.99, 1046.5]);
}

export function playIncorrectSound() {
  const g = getContext();
  if (!g) return;
  playThud(g.ctx, g.master);
}

export function useSceneAmbience(slug: string | undefined) {
  const prevRef = useRef<Stoppable | null>(null);

  useEffect(() => {
    if (!slug) return;
    const g = getContext();
    if (!g) return;

    const previous = prevRef.current;
    const next = buildAmbience(g.ctx, g.master, slug);
    prevRef.current = next;

    if (previous) previous.stop();

    return () => {
      next.stop();
      if (prevRef.current === next) prevRef.current = null;
    };
  }, [slug]);
}
