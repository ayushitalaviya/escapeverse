// One declarative ambience recipe per scene slug — matches SCENE_VISUALS'
// `amb` flavor text 1:1 (src/lib/game/scene-visuals.ts). buildAmbience() is
// the single interpreter every scene runs through.

import { noiseBurst, pluckTone, startDrone, startFilteredNoise, startPulse, type Stoppable } from "./synth";

type PulseKind = "clock-tick" | "hull-tick" | "horn" | "chirp" | "thunder";

type AmbienceRecipe = {
  noise?: {
    filterType: BiquadFilterType;
    freq: number;
    q?: number;
    gain: number;
    lfoRate?: number;
    lfoDepth?: number;
    lfoTarget?: "frequency" | "gain";
  };
  drone?: { freq: number; detune?: number; gain: number; lfoRate?: number; lfoDepth?: number; buzzy?: boolean };
  pulses?: { kind: PulseKind; everyMs: number; jitterMs?: number }[];
};

const RECIPES: Record<string, AmbienceRecipe> = {
  haunted: {
    noise: { filterType: "lowpass", freq: 500, gain: 0.05, lfoRate: 0.08, lfoDepth: 180 },
    pulses: [{ kind: "clock-tick", everyMs: 3800, jitterMs: 600 }],
  },
  pirate: {
    noise: { filterType: "lowpass", freq: 700, gain: 0.07, lfoRate: 0.15, lfoDepth: 90, lfoTarget: "gain" },
    pulses: [{ kind: "horn", everyMs: 9000, jitterMs: 4000 }],
  },
  Space: {
    drone: { freq: 58, detune: 5, gain: 0.06, lfoRate: 0.18, lfoDepth: 0.015 },
    noise: { filterType: "highpass", freq: 2600, gain: 0.02 },
    pulses: [{ kind: "hull-tick", everyMs: 5200, jitterMs: 1500 }],
  },
  jungle: {
    noise: { filterType: "bandpass", freq: 900, q: 0.5, gain: 0.04 },
    pulses: [
      { kind: "chirp", everyMs: 2200, jitterMs: 1800 },
      { kind: "thunder", everyMs: 14000, jitterMs: 8000 },
    ],
  },
  cyber: {
    drone: { freq: 90, detune: 8, gain: 0.045, buzzy: true },
    noise: { filterType: "highpass", freq: 1800, gain: 0.05 },
  },
  detective: {
    drone: { freq: 220, detune: 4, gain: 0.035, lfoRate: 4.2, lfoDepth: 0.006 },
    noise: { filterType: "lowpass", freq: 2000, gain: 0.025 },
    pulses: [{ kind: "horn", everyMs: 6000, jitterMs: 3000 }],
  },
  time: {
    noise: { filterType: "lowpass", freq: 500, gain: 0.04, lfoRate: 0.1, lfoDepth: 150 },
    pulses: [{ kind: "clock-tick", everyMs: 1400, jitterMs: 300 }],
  },
};

function firePulse(kind: PulseKind, ctx: AudioContext, dest: AudioNode) {
  switch (kind) {
    case "clock-tick":
      noiseBurst(ctx, dest, { duration: 0.05, gain: 0.06, freq: 3200 });
      break;
    case "hull-tick":
      pluckTone(ctx, dest, 1200, { duration: 0.08, gain: 0.05, type: "square" });
      break;
    case "horn":
      pluckTone(ctx, dest, 110, { duration: 1.4, gain: 0.09, type: "sawtooth" });
      break;
    case "chirp":
      pluckTone(ctx, dest, 2200 + Math.random() * 800, { duration: 0.12, gain: 0.05, type: "sine" });
      break;
    case "thunder":
      noiseBurst(ctx, dest, { duration: 1.1, gain: 0.14, freq: 220 });
      break;
  }
}

export function buildAmbience(ctx: AudioContext, dest: AudioNode, slug: string): Stoppable {
  const recipe = RECIPES[slug] ?? RECIPES.haunted;
  const layers: Stoppable[] = [];

  if (recipe.noise) layers.push(startFilteredNoise(ctx, dest, recipe.noise));
  if (recipe.drone) layers.push(startDrone(ctx, dest, recipe.drone));
  if (recipe.pulses) {
    recipe.pulses.forEach((p) => {
      layers.push(
        startPulse(ctx, dest, {
          everyMs: p.everyMs,
          jitterMs: p.jitterMs,
          make: (c, d) => firePulse(p.kind, c, d),
        }),
      );
    });
  }

  return {
    stop() {
      layers.forEach((l) => l.stop());
    },
  };
}
