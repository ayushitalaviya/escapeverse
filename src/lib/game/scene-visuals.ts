// Per-scene visual tokens ported from "EscapeVerse Gameplay.dc.html" (design
// project 87fde955-ede1-4144-81b4-9b49bb95abe2), keyed by our real scene
// slugs (src/lib/game/campaign-levels.ts). The design's 7 `W` entries map
// 1:1 by index to our real SCENES array (same order, same names).

export type FxMode =
  | "fog"
  | "spray"
  | "zero"
  | "fireflies"
  | "rain"
  | "smoke"
  | "fragments";

export type SceneVisual = {
  acc: string;
  kick: string;
  amb: string;
  mode: FxMode;
  art: {
    kind: string;
    bg: string;
    bd: string;
    fg: string;
    rad: string;
    field: string;
  };
};

export const SCENE_VISUALS: Record<string, SceneVisual> = {
  haunted: {
    acc: "#C9B7FF",
    kick: "World 01 · Victorian",
    amb: "Whispers · wind · a distant clock",
    mode: "fog",
    art: {
      kind: "Ghost diary",
      bg: "linear-gradient(160deg, rgba(238,230,208,.94), rgba(214,203,176,.9))",
      bd: "rgba(120,100,70,.5)",
      fg: "#221B12",
      rad: "6px",
      field: "rgba(255,252,244,.5)",
    },
  },
  pirate: {
    acc: "#FFC773",
    kick: "World 02 · Sunset waters",
    amb: "Ocean · rigging · a low horn",
    mode: "spray",
    art: {
      kind: "Captain's log",
      bg: "linear-gradient(160deg, rgba(244,226,192,.94), rgba(212,186,142,.9))",
      bd: "rgba(120,86,44,.55)",
      fg: "#2A1D0E",
      rad: "4px",
      field: "rgba(255,248,232,.52)",
    },
  },
  Space: {
    acc: "#8FE9FF",
    kick: "World 03 · Orbital wreck",
    amb: "Synth drone · hull tick · vent hiss",
    mode: "zero",
    art: {
      kind: "AURA-9 terminal",
      bg: "linear-gradient(160deg, rgba(12,26,38,.86), rgba(8,16,26,.9))",
      bd: "rgba(140,230,255,.42)",
      fg: "#D8F4FF",
      rad: "10px",
      field: "rgba(140,230,255,.08)",
    },
  },
  jungle: {
    acc: "#9BE87A",
    kick: "World 04 · Forgotten temple",
    amb: "Birds · water · distant thunder",
    mode: "fireflies",
    art: {
      kind: "Temple stone",
      bg: "linear-gradient(160deg, rgba(58,62,48,.9), rgba(34,38,30,.92))",
      bd: "rgba(190,220,150,.35)",
      fg: "#E4F1D4",
      rad: "3px",
      field: "rgba(200,230,170,.09)",
    },
  },
  cyber: {
    acc: "#FF7FD4",
    kick: "World 05 · Sector 07",
    amb: "Electric hum · rain · traffic",
    mode: "rain",
    art: {
      kind: "Terminal · root shell",
      bg: "linear-gradient(160deg, rgba(22,8,28,.88), rgba(8,6,16,.92))",
      bd: "rgba(255,127,212,.42)",
      fg: "#FFE4F6",
      rad: "12px",
      field: "rgba(255,127,212,.09)",
    },
  },
  detective: {
    acc: "#FFD9A0",
    kick: "World 06 · 1947",
    amb: "Jazz · rain on glass · a fan",
    mode: "smoke",
    art: {
      kind: "Case file",
      bg: "linear-gradient(160deg, rgba(226,214,186,.94), rgba(198,184,152,.9))",
      bd: "rgba(96,76,48,.5)",
      fg: "#241C10",
      rad: "2px",
      field: "rgba(252,247,234,.55)",
    },
  },
  time: {
    acc: "#B9A6FF",
    kick: "World 07 · Fractured",
    amb: "Echoing clocks · reversed wind",
    mode: "fragments",
    art: {
      kind: "Chronometer",
      bg: "linear-gradient(160deg, rgba(24,20,44,.86), rgba(12,10,24,.92))",
      bd: "rgba(185,166,255,.42)",
      fg: "#EDE7FF",
      rad: "28px 28px 20px 20px",
      field: "rgba(185,166,255,.1)",
    },
  },
};

export function getSceneVisual(slug: string): SceneVisual {
  return SCENE_VISUALS[slug] ?? SCENE_VISUALS.haunted;
}
