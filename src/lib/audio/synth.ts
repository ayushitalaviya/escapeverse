// Everything here is generated at runtime via the Web Audio API — no audio
// assets exist in this project. Every helper returns a `{ stop() }` disposer
// so a scene's ambience graph can be fully torn down on scene change/unmount.

export type Stoppable = { stop: () => void };

const noiseBufferCache = new WeakMap<AudioContext, AudioBuffer>();

export function getNoiseBuffer(ctx: AudioContext): AudioBuffer {
  const cached = noiseBufferCache.get(ctx);
  if (cached) return cached;
  const seconds = 2;
  const buffer = ctx.createBuffer(1, ctx.sampleRate * seconds, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  noiseBufferCache.set(ctx, buffer);
  return buffer;
}

function fadeInGain(ctx: AudioContext, target: number, attack = 1.2): GainNode {
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0, ctx.currentTime);
  gain.gain.linearRampToValueAtTime(target, ctx.currentTime + attack);
  return gain;
}

function fadeOutAndStop(ctx: AudioContext, gain: GainNode, nodes: AudioScheduledSourceNode[], release = 0.6) {
  const now = ctx.currentTime;
  gain.gain.cancelScheduledValues(now);
  gain.gain.setValueAtTime(gain.gain.value, now);
  gain.gain.linearRampToValueAtTime(0, now + release);
  nodes.forEach((n) => {
    try {
      n.stop(now + release + 0.05);
    } catch {
      // already stopped
    }
  });
}

export function startFilteredNoise(
  ctx: AudioContext,
  dest: AudioNode,
  opts: {
    filterType: BiquadFilterType;
    freq: number;
    q?: number;
    gain: number;
    lfoRate?: number;
    lfoDepth?: number;
    lfoTarget?: "frequency" | "gain";
  },
): Stoppable {
  const src = ctx.createBufferSource();
  src.buffer = getNoiseBuffer(ctx);
  src.loop = true;

  const filter = ctx.createBiquadFilter();
  filter.type = opts.filterType;
  filter.frequency.value = opts.freq;
  filter.Q.value = opts.q ?? 0.7;

  const gain = fadeInGain(ctx, opts.gain);
  src.connect(filter).connect(gain).connect(dest);
  src.start();

  let lfo: OscillatorNode | null = null;
  let lfoGain: GainNode | null = null;
  if (opts.lfoRate) {
    lfo = ctx.createOscillator();
    lfo.frequency.value = opts.lfoRate;
    lfoGain = ctx.createGain();
    lfoGain.gain.value = opts.lfoDepth ?? opts.freq * 0.4;
    lfo.connect(lfoGain);
    lfoGain.connect(opts.lfoTarget === "gain" ? gain.gain : filter.frequency);
    lfo.start();
  }

  return {
    stop() {
      fadeOutAndStop(ctx, gain, lfo ? [src, lfo] : [src]);
    },
  };
}

export function startDrone(
  ctx: AudioContext,
  dest: AudioNode,
  opts: { freq: number; detune?: number; gain: number; lfoRate?: number; lfoDepth?: number; buzzy?: boolean },
): Stoppable {
  const osc1 = ctx.createOscillator();
  osc1.type = opts.buzzy ? "sawtooth" : "sine";
  osc1.frequency.value = opts.freq;

  const osc2 = ctx.createOscillator();
  osc2.type = opts.buzzy ? "sawtooth" : "triangle";
  osc2.frequency.value = opts.freq;
  osc2.detune.value = opts.detune ?? 6;

  const gain = fadeInGain(ctx, opts.gain, 1.6);
  osc1.connect(gain);
  osc2.connect(gain);
  gain.connect(dest);
  osc1.start();
  osc2.start();

  let lfo: OscillatorNode | null = null;
  let lfoGain: GainNode | null = null;
  if (opts.lfoRate) {
    lfo = ctx.createOscillator();
    lfo.frequency.value = opts.lfoRate;
    lfoGain = ctx.createGain();
    lfoGain.gain.value = opts.lfoDepth ?? opts.gain * 0.5;
    lfo.connect(lfoGain);
    lfoGain.connect(gain.gain);
    lfo.start();
  }

  return {
    stop() {
      fadeOutAndStop(ctx, gain, lfo ? [osc1, osc2, lfo] : [osc1, osc2]);
    },
  };
}

export function startPulse(
  ctx: AudioContext,
  dest: AudioNode,
  opts: { everyMs: number; jitterMs?: number; make: (ctx: AudioContext, dest: AudioNode) => void },
): Stoppable {
  let timer: ReturnType<typeof setTimeout> | null = null;
  let stopped = false;

  function schedule() {
    const jitter = opts.jitterMs ? Math.random() * opts.jitterMs : 0;
    timer = setTimeout(() => {
      if (stopped) return;
      opts.make(ctx, dest);
      schedule();
    }, opts.everyMs + jitter);
  }
  schedule();

  return {
    stop() {
      stopped = true;
      if (timer) clearTimeout(timer);
    },
  };
}

export function pluckTone(ctx: AudioContext, dest: AudioNode, freq: number, opts: { duration?: number; gain?: number; type?: OscillatorType } = {}) {
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  osc.type = opts.type ?? "sine";
  osc.frequency.value = freq;

  const gain = ctx.createGain();
  const peak = opts.gain ?? 0.2;
  const duration = opts.duration ?? 0.4;
  gain.gain.setValueAtTime(0, now);
  gain.gain.linearRampToValueAtTime(peak, now + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

  osc.connect(gain).connect(dest);
  osc.start(now);
  osc.stop(now + duration + 0.05);
}

export function noiseBurst(ctx: AudioContext, dest: AudioNode, opts: { duration?: number; gain?: number; freq?: number } = {}) {
  const now = ctx.currentTime;
  const src = ctx.createBufferSource();
  src.buffer = getNoiseBuffer(ctx);

  const filter = ctx.createBiquadFilter();
  filter.type = "lowpass";
  filter.frequency.value = opts.freq ?? 800;

  const gain = ctx.createGain();
  const peak = opts.gain ?? 0.15;
  const duration = opts.duration ?? 0.3;
  gain.gain.setValueAtTime(0, now);
  gain.gain.linearRampToValueAtTime(peak, now + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

  src.connect(filter).connect(gain).connect(dest);
  src.start(now);
  src.stop(now + duration + 0.05);
}

export function playChime(ctx: AudioContext, dest: AudioNode, notes: number[]) {
  const now = ctx.currentTime;
  notes.forEach((freq, i) => {
    const start = now + i * 0.1;
    const osc = ctx.createOscillator();
    osc.type = "triangle";
    osc.frequency.value = freq;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0, start);
    gain.gain.linearRampToValueAtTime(0.22, start + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, start + 0.5);

    osc.connect(gain).connect(dest);
    osc.start(start);
    osc.stop(start + 0.55);
  });
}

export function playThud(ctx: AudioContext, dest: AudioNode) {
  const now = ctx.currentTime;

  const osc = ctx.createOscillator();
  osc.type = "sine";
  osc.frequency.setValueAtTime(220, now);
  osc.frequency.exponentialRampToValueAtTime(70, now + 0.35);

  const oscGain = ctx.createGain();
  oscGain.gain.setValueAtTime(0.25, now);
  oscGain.gain.exponentialRampToValueAtTime(0.001, now + 0.4);

  osc.connect(oscGain).connect(dest);
  osc.start(now);
  osc.stop(now + 0.45);

  noiseBurst(ctx, dest, { duration: 0.18, gain: 0.12, freq: 400 });
}
