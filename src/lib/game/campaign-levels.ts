import { GENERATED_QUESTIONS } from "./question-bank-generated";

export type QuestionDifficulty = "Easy" | "Easy-Medium" | "Medium" | "Medium-Hard" | "Hard";

export const DIFFICULTY_ORDER: QuestionDifficulty[] = ["Easy", "Easy-Medium", "Medium", "Medium-Hard", "Hard"];

// A single puzzle. Many of these exist per (sceneId, difficulty) pair — one
// is drawn at random each time a player reaches that slot. Never store a
// fixed prompt/answer against a slot id directly; always go through the bank.
export type QuestionDefinition = {
  id: number;
  sceneId: number;
  difficulty: QuestionDifficulty;
  title: string;
  prompt: string;
  /** Case-insensitive, trimmed exact match. */
  answer: string;
  /** Escalating from a subtle nudge to a near-explicit clue. */
  hints: string[];
  /** Accepted-as-"close" synonyms/variants — not correct, but close enough
   * to encourage rather than flatly reject (e.g. "SPIRIT" for a GHOST answer). */
  closeAnswers?: string[];
  /** Shown after the task is solved or the answer revealed — the full
   * reasoning behind the answer. Falls back to the hints (which already
   * walk through the logic step by step) when not explicitly written. */
  explanation?: string;
};

// A fixed position within a scene — the obstacle track, routing, and unlock
// logic all key off this stable id. WHICH question appears here is decided
// at render time from QUESTION_BANK, not stored here.
export type SlotDefinition = {
  id: number;
  sceneId: number;
  difficulty: QuestionDifficulty;
  /** Shown on the obstacle track before this task is solved. */
  obstacleEmoji: string;
  /** Shown once this task is solved — the obstacle "clearing". */
  clearedEmoji: string;
};

export type SceneDefinition = {
  id: number;
  tierId: number;
  name: string;
  /** Single representative emoji shown on the room-map node. */
  icon: string;
  /** Folder name under /public/scenes/<slug>/ holding 1.jpeg..5.jpeg, one per task. */
  slug: string;
  narrative: string;
  floatingEmojis: string[];
  levelIds: number[];
};

export type TierDefinition = {
  id: number;
  name: string;
  sceneIds: number[];
};

// Five tasks make up one themed scene, always in Easy -> Hard order; clearing
// all five moves you to the next scene, and clearing every scene in a tier
// moves you to the next, harder tier.
export const SLOTS: SlotDefinition[] = [
  // --- Scene 1: Haunted Mansion ---
  { id: 1, sceneId: 1, difficulty: "Easy", obstacleEmoji: "🚪", clearedEmoji: "🔓" },
  { id: 2, sceneId: 1, difficulty: "Easy-Medium", obstacleEmoji: "🕯️", clearedEmoji: "✨" },
  { id: 3, sceneId: 1, difficulty: "Medium", obstacleEmoji: "🎹", clearedEmoji: "🎶" },
  { id: 4, sceneId: 1, difficulty: "Medium-Hard", obstacleEmoji: "🖼️", clearedEmoji: "🚶" },
  { id: 5, sceneId: 1, difficulty: "Hard", obstacleEmoji: "🔒", clearedEmoji: "🌙" },

  // --- Scene 2: Pirate Ship ---
  { id: 6, sceneId: 2, difficulty: "Easy", obstacleEmoji: "🪢", clearedEmoji: "✅" },
  { id: 7, sceneId: 2, difficulty: "Easy-Medium", obstacleEmoji: "📦", clearedEmoji: "💰" },
  { id: 8, sceneId: 2, difficulty: "Medium", obstacleEmoji: "👀", clearedEmoji: "✅" },
  { id: 9, sceneId: 2, difficulty: "Medium-Hard", obstacleEmoji: "🪵", clearedEmoji: "🏝️" },
  { id: 10, sceneId: 2, difficulty: "Hard", obstacleEmoji: "⚓", clearedEmoji: "⛵" },

  // --- Scene 3: Space Station ---
  { id: 11, sceneId: 3, difficulty: "Easy", obstacleEmoji: "🖥️", clearedEmoji: "💡" },
  { id: 12, sceneId: 3, difficulty: "Easy-Medium", obstacleEmoji: "🔧", clearedEmoji: "💨" },
  { id: 13, sceneId: 3, difficulty: "Medium", obstacleEmoji: "🔒", clearedEmoji: "🚪" },
  { id: 14, sceneId: 3, difficulty: "Medium-Hard", obstacleEmoji: "🤖", clearedEmoji: "✅" },
  { id: 15, sceneId: 3, difficulty: "Hard", obstacleEmoji: "⚡", clearedEmoji: "✅" },

  // --- Scene 4: Jungle Adventure ---
  { id: 16, sceneId: 4, difficulty: "Easy", obstacleEmoji: "🌉", clearedEmoji: "✅" },
  { id: 17, sceneId: 4, difficulty: "Easy-Medium", obstacleEmoji: "🐒", clearedEmoji: "✅" },
  { id: 18, sceneId: 4, difficulty: "Medium", obstacleEmoji: "🗿", clearedEmoji: "✅" },
  { id: 19, sceneId: 4, difficulty: "Medium-Hard", obstacleEmoji: "🕳️", clearedEmoji: "✅" },
  { id: 20, sceneId: 4, difficulty: "Hard", obstacleEmoji: "💰", clearedEmoji: "🏆" },

  // --- Scene 5: Cyber City ---
  { id: 21, sceneId: 5, difficulty: "Easy", obstacleEmoji: "🔐", clearedEmoji: "✅" },
  { id: 22, sceneId: 5, difficulty: "Easy-Medium", obstacleEmoji: "🤖", clearedEmoji: "✅" },
  { id: 23, sceneId: 5, difficulty: "Medium", obstacleEmoji: "🔌", clearedEmoji: "✅" },
  { id: 24, sceneId: 5, difficulty: "Medium-Hard", obstacleEmoji: "💡", clearedEmoji: "✅" },
  { id: 25, sceneId: 5, difficulty: "Hard", obstacleEmoji: "👾", clearedEmoji: "🏆" },

  // --- Scene 6: Detective Mystery ---
  { id: 26, sceneId: 6, difficulty: "Easy", obstacleEmoji: "🔍", clearedEmoji: "✅" },
  { id: 27, sceneId: 6, difficulty: "Easy-Medium", obstacleEmoji: "🖐️", clearedEmoji: "✅" },
  { id: 28, sceneId: 6, difficulty: "Medium", obstacleEmoji: "🔒", clearedEmoji: "💎" },
  { id: 29, sceneId: 6, difficulty: "Medium-Hard", obstacleEmoji: "✉️", clearedEmoji: "✅" },
  { id: 30, sceneId: 6, difficulty: "Hard", obstacleEmoji: "🏃", clearedEmoji: "🚔" },

  // --- Scene 7: Time Travel ---
  { id: 31, sceneId: 7, difficulty: "Easy", obstacleEmoji: "🕰️", clearedEmoji: "✅" },
  { id: 32, sceneId: 7, difficulty: "Easy-Medium", obstacleEmoji: "🌀", clearedEmoji: "✅" },
  { id: 33, sceneId: 7, difficulty: "Medium", obstacleEmoji: "♾️", clearedEmoji: "✅" },
  { id: 34, sceneId: 7, difficulty: "Medium-Hard", obstacleEmoji: "💎", clearedEmoji: "✅" },
  { id: 35, sceneId: 7, difficulty: "Hard", obstacleEmoji: "🌀", clearedEmoji: "🏠" },
];

// Starter pool — one verified question per (scene, difficulty) slot, tagged
// to match its original position. Combined with GENERATED_QUESTIONS below
// (the full 100-per-theme bank from the background workflow) into the final
// QUESTION_BANK further down this file.
const SEED_QUESTIONS: QuestionDefinition[] = [
  {
    id: 1,
    sceneId: 1,
    difficulty: "Easy",
    title: "The Whispering Door",
    prompt:
      "A ghost whispers from behind the door: \"I was the 3rd spirit to haunt this mansion, and 2 more spirits arrived after me.\"\nHow many spirits haunt the mansion in total?",
    answer: "5",
    hints: [
      "Add the spirits before and after, plus the ghost itself.",
      "3rd means 2 spirits were already haunting the mansion before this one arrived.",
      "2 (before) + 1 (this ghost) + 2 (after) = 5.",
    ],
    explanation: "Being the 3rd spirit means 2 others already haunted the mansion before it. Add those 2, the ghost itself, and the 2 that arrived afterward: 2 + 1 + 2 = 5 spirits in total.",
  },
  {
    id: 2,
    sceneId: 1,
    difficulty: "Easy-Medium",
    title: "The Candlelit Chandelier",
    prompt:
      "The chandelier's candles are arranged in 4 rows. Row 1 has 3 candles, and each row after has 2 more than the row before it.\nHow many candles in total?",
    answer: "24",
    hints: ["List each row: 3, 5, 7, 9.", "Add all four rows together.", "3 + 5 + 7 + 9 = 24."],
    explanation: "Each row has 2 more candles than the last, starting from 3: that gives rows of 3, 5, 7, and 9. Adding them up: 3 + 5 + 7 + 9 = 24 candles.",
  },
  {
    id: 3,
    sceneId: 1,
    difficulty: "Medium",
    title: "The Silent Piano",
    prompt:
      "No one is sitting on the bench, yet the piano keeps playing itself in the dead of night.\nWho — or what — is playing it?",
    answer: "GHOST",
    closeAnswers: ["SPIRIT", "PHANTOM", "SPECTER", "SOUL"],
    hints: [
      "Think about who else might still be in this mansion.",
      "It has no body, but it lingers in these halls.",
      "A GHOST is playing it.",
    ],
    explanation: "Nothing physical is touching the keys, so the mover has to be something without a body that still lingers in the mansion — a GHOST.",
  },
  {
    id: 4,
    sceneId: 1,
    difficulty: "Medium-Hard",
    title: "The Portrait Hall",
    prompt:
      "Four portraits hang in a row. The knight is left of the queen. The queen is left of the jester. The ghost is right of the jester.\n" +
      "Which position (1st–4th) is the ghost in?",
    answer: "4",
    hints: [
      "Order them left to right using the clues.",
      "The order is: knight, queen, jester, ghost.",
      "The ghost is in the 4th position.",
    ],
    explanation: "Chaining the clues left-to-right: knight is left of queen, queen is left of jester, and ghost is right of jester — giving the order knight, queen, jester, ghost. The ghost lands in the 4th position.",
  },
  {
    id: 5,
    sceneId: 1,
    difficulty: "Hard",
    title: "The Front Door",
    prompt:
      "The hallway clock strikes once every hour, except it strikes twice on the 4th hour.\n" +
      "From 1 o'clock to 6 o'clock, how many total strikes are there?",
    answer: "7",
    hints: [
      "List each hour's strikes: 1, 2, 3, 4, 5, 6 o'clock.",
      "Every hour strikes once, except the 4th hour strikes twice.",
      "1+1+1+2+1+1 = 7.",
    ],
  },

  {
    id: 6,
    sceneId: 2,
    difficulty: "Easy",
    title: "The Tangled Rigging",
    prompt: "A rope is cut into 3 equal pieces. Each piece is then cut in half.\nHow many pieces of rope are there now?",
    answer: "6",
    hints: ["First figure out how many pieces after the first cut.", "3 pieces, each then cut into 2.", "3 × 2 = 6 pieces."],
  },
  {
    id: 7,
    sceneId: 2,
    difficulty: "Easy-Medium",
    title: "The Captain's Chest",
    prompt:
      "CHEST COMBINATION — a 3-digit number.\n" +
      "✓ All digits are odd\n" +
      "✓ The digits add up to 9\n" +
      "✓ No digit repeats\n" +
      "✓ The digits strictly decrease from left to right",
    answer: "531",
    hints: [
      "Only one set of three different odd digits adds up to 9 — find it.",
      "The digits are 1, 3, and 5 in some order.",
      "Arrange them from largest to smallest: 531.",
    ],
  },
  {
    id: 8,
    sceneId: 2,
    difficulty: "Medium",
    title: "The Crow's Nest Watch",
    prompt:
      "Look-outs take turns in the crow's nest every 20 minutes, starting at 6:00.\nHow many minutes after 6:00 does the 4th look-out start their watch?",
    answer: "60",
    hints: ["List the start times: 0, 20, 40, 60 minutes after 6:00.", "The 4th watch starts after 3 full intervals.", "3 × 20 = 60 minutes."],
  },
  {
    id: 9,
    sceneId: 2,
    difficulty: "Medium-Hard",
    title: "The Plank Riddle",
    prompt: "What has a bed but never sleeps, and a mouth but never speaks?",
    answer: "RIVER",
    closeAnswers: ["STREAM", "CREEK", "BROOK"],
    hints: ["Think of something found flowing through nature.", "It flows toward the sea.", "A RIVER."],
  },
  {
    id: 10,
    sceneId: 2,
    difficulty: "Hard",
    title: "Setting Sail",
    prompt: "The ship sails at 15 knots. It needs to cover 90 nautical miles to reach open water.\nHow many hours will that take?",
    answer: "6",
    hints: ["Divide the distance by the speed.", "90 ÷ 15 = ?", "It takes 6 hours."],
  },

  {
    id: 11,
    sceneId: 3,
    difficulty: "Easy",
    title: "The Flickering Console",
    prompt:
      "A control panel has 3 rows of switches. Each row has twice as many switches as the row above it. The top row has 2 switches.\n" +
      "How many switches in total?",
    answer: "14",
    hints: ["Work out each row: 2, 4, 8.", "Each row doubles the one above.", "2 + 4 + 8 = 14."],
  },
  {
    id: 12,
    sceneId: 3,
    difficulty: "Easy-Medium",
    title: "The Oxygen Valve",
    prompt: "Oxygen is leaking at 3 liters per minute. There are 150 liters left.\nAfter how many minutes will oxygen run out?",
    answer: "50",
    hints: ["Divide the total oxygen by the leak rate.", "150 ÷ 3 = ?", "50 minutes."],
  },
  {
    id: 13,
    sceneId: 3,
    difficulty: "Medium",
    title: "The Airlock Code",
    prompt:
      "AIRLOCK CODE — a 4-digit number.\n" +
      "✓ Between 6000 and 7000\n" +
      "✓ All digits are even, no repeats\n" +
      "✓ Digits add up to 18\n" +
      "✓ The last digit is the smallest digit\n" +
      "✓ The second digit is larger than the third digit",
    answer: "6840",
    hints: [
      "The first digit must be 6, since the code is between 6000 and 7000.",
      "The remaining three digits are 0, 4, and 8 in some order.",
      "Largest of those goes second, smaller goes third, smallest goes last: 6840.",
    ],
  },
  {
    id: 14,
    sceneId: 3,
    difficulty: "Medium-Hard",
    title: "The Robot's Riddle",
    prompt: "What part of a computer is often nicknamed its \"brain,\" processing all its instructions?",
    answer: "CPU",
    closeAnswers: ["PROCESSOR"],
    hints: ["It's often nicknamed the computer's brain.", "It's an abbreviation.", "The answer is CPU."],
  },
  {
    id: 15,
    sceneId: 3,
    difficulty: "Hard",
    title: "Restoring Power",
    prompt: "The station's backup battery charges 8% every 10 minutes. Starting from 20%, how many minutes until it reaches 100%?",
    answer: "100",
    hints: [
      "Work out how many percent are still needed: 100 − 20 = 80%.",
      "80 ÷ 8 = 10 charging intervals.",
      "10 × 10 minutes = 100 minutes.",
    ],
  },

  {
    id: 16,
    sceneId: 4,
    difficulty: "Easy",
    title: "Build Rope Bridge",
    prompt:
      "You tie 5 equal rope segments together to build a bridge. Each knot uses 0.5 meters of rope, and 4 knots are needed to join all 5 segments.\n" +
      "Each segment is 3 meters long. How many meters of usable bridge do you get after the knots?",
    answer: "13",
    hints: [
      "First find the total rope length before tying: 5 × 3 = 15 meters.",
      "4 knots are needed, each using 0.5 meters.",
      "15 − (4 × 0.5) = 13 meters.",
    ],
  },
  {
    id: 17,
    sceneId: 4,
    difficulty: "Easy-Medium",
    title: "Match Jungle Animals",
    prompt: "A troop of monkeys has twice as many members as a group of parrots. Together they total 18 animals.\nHow many monkeys are there?",
    answer: "12",
    hints: [
      "Let the parrot group be some number, and monkeys are double that.",
      "Together they make 3 times the parrot group.",
      "3 × 6 = 18, so parrots = 6 and monkeys = 12.",
    ],
  },
  {
    id: 18,
    sceneId: 4,
    difficulty: "Medium",
    title: "Solve Temple Puzzle",
    prompt:
      "TEMPLE DOOR — a 3-digit code.\n" +
      "✓ Each digit is a Fibonacci number (1, 2, 3, 5, 8)\n" +
      "✓ No digit repeats\n" +
      "✓ The digits add up to 10\n" +
      "✓ The digits are in increasing order",
    answer: "235",
    hints: [
      "Fibonacci digits you can use: 1, 2, 3, 5, 8.",
      "Only one set of three different Fibonacci digits adds up to 10.",
      "In increasing order, the code is 235.",
    ],
  },
  {
    id: 19,
    sceneId: 4,
    difficulty: "Medium-Hard",
    title: "Escape Quicksand",
    prompt:
      "Quicksand pulls you down 2 inches every minute, but a vine pulls you up 5 inches every 3 minutes.\n" +
      "After 6 minutes, how many inches deeper are you than when you started (down minus up)?",
    answer: "2",
    hints: [
      "Work out how far you sink in 6 minutes: 2 × 6 = 12 inches.",
      "Work out how far the vine pulls you up: 5 inches every 3 minutes, so twice in 6 minutes = 10 inches.",
      "12 − 10 = 2 inches deeper.",
    ],
  },
  {
    id: 20,
    sceneId: 4,
    difficulty: "Hard",
    title: "Find Golden Idol",
    prompt: "The golden idol weighs 3 times as much as the stone tablet next to it. Together they weigh 800 grams.\nHow much does the idol alone weigh (in grams)?",
    answer: "600",
    hints: [
      "Let the tablet's weight be one part, and the idol is three of those parts.",
      "Together that's four equal parts equal to 800 grams.",
      "800 ÷ 4 = 200, so the idol weighs 3 × 200 = 600 grams.",
    ],
  },

  {
    id: 21,
    sceneId: 5,
    difficulty: "Easy",
    title: "Hack Security System",
    prompt:
      "SECURITY BYPASS — a 4-digit code.\n" +
      "✓ Between 4000 and 4100\n" +
      "✓ All digits distinct\n" +
      "✓ Digits add up to 18\n" +
      "✓ The tens digit is even\n" +
      "✓ The units digit is greater than the tens digit",
    answer: "4068",
    hints: [
      "The number is 40XY — the first two digits are fixed at 4 and 0.",
      "The last two digits add up to 14, and both are even.",
      "Since the units digit must be greater than the tens digit, the code is 4068.",
    ],
  },
  {
    id: 22,
    sceneId: 5,
    difficulty: "Easy-Medium",
    title: "Repair Robot",
    prompt: "A robot's battery drains 4% per hour but recharges 1% every 15 minutes while docked.\nIf it stays docked, what is its NET percent change per hour?",
    answer: "0",
    hints: [
      "Work out the recharge rate per hour: 4 intervals of 15 minutes, each adding 1%.",
      "That's 4% recharged per hour.",
      "4% drained − 4% recharged = 0% net change.",
    ],
  },
  {
    id: 23,
    sceneId: 5,
    difficulty: "Medium",
    title: "Solve Circuit Puzzle",
    prompt:
      "Three circuits activate in sequence. Circuit B activates 2 seconds after Circuit A. Circuit C activates 3 seconds after Circuit B.\n" +
      "If Circuit A activates at second 0, at what second does Circuit C activate?",
    answer: "5",
    hints: ["Circuit B activates 2 seconds after A, so at second 2.", "Circuit C activates 3 seconds after B.", "2 + 3 = 5 seconds."],
  },
  {
    id: 24,
    sceneId: 5,
    difficulty: "Medium-Hard",
    title: "Restore City Power",
    prompt: "The city has 4 power grids. Each grid powers 3 times as many homes as the last. The smallest grid powers 50 homes.\nHow many homes does the LARGEST (4th) grid power?",
    answer: "1350",
    hints: ["Each grid triples the size of the one before it.", "Grid sizes: 50, 150, 450, and then...", "50 × 3 × 3 × 3 = 1350."],
  },
  {
    id: 25,
    sceneId: 5,
    difficulty: "Hard",
    title: "Defeat AI",
    prompt:
      "OVERRIDE CODE — a 2-digit number.\n" +
      "✓ It's a perfect square\n" +
      "✓ It's greater than 50\n" +
      "✓ Multiplying its two digits together gives more than 20",
    answer: "64",
    hints: [
      "Two-digit perfect squares greater than 50 are 64 and 81.",
      "Multiply the digits of each: 6×4=24, and 8×1=8.",
      "Only 64 has a digit product greater than 20 — the code is 64.",
    ],
  },

  {
    id: 26,
    sceneId: 6,
    difficulty: "Easy",
    title: "Find Clues",
    prompt: "You find 3 footprints, 2 fingerprints, and 1 torn note at the scene. Each clue takes 4 minutes to examine.\nHow many minutes will examining ALL the clues take?",
    answer: "24",
    hints: ["First count the total number of clues: 3 + 2 + 1.", "That's 6 clues in total.", "6 × 4 minutes = 24 minutes."],
  },
  {
    id: 27,
    sceneId: 6,
    difficulty: "Easy-Medium",
    title: "Match Fingerprints",
    prompt: "You lift 5 fingerprints from the crime scene. 2 of them belong to museum staff, not suspects.\nHow many fingerprints belong to actual suspects?",
    answer: "3",
    hints: ["Subtract the staff fingerprints from the total.", "5 total, minus 2 staff.", "5 − 2 = 3 suspect fingerprints."],
  },
  {
    id: 28,
    sceneId: 6,
    difficulty: "Medium",
    title: "Crack Safe",
    prompt:
      "SAFE COMBINATION — a 3-digit number.\n" +
      "✓ Each digit is prime (2, 3, 5, or 7)\n" +
      "✓ No digit repeats\n" +
      "✓ The digits add up to 15\n" +
      "✓ The digits are in decreasing order (left to right)",
    answer: "753",
    hints: [
      "Prime digits to choose from: 2, 3, 5, 7.",
      "Only one set of three different prime digits adds up to 15.",
      "Arranged from largest to smallest: 753.",
    ],
  },
  {
    id: 29,
    sceneId: 6,
    difficulty: "Medium-Hard",
    title: "Decode Message",
    prompt: "DECODE THE NOTE — shifted forward by 4 letters (Caesar cipher):\nNIAIP\nDecode it to find what was stolen.",
    answer: "JEWEL",
    closeAnswers: ["GEM", "DIAMOND", "JEWELRY"],
    hints: [
      "Each letter was shifted forward by 4 to encode it — shift backward by 4 to decode.",
      "The first letter, N, decodes to J.",
      "The word is JEWEL.",
    ],
  },
  {
    id: 30,
    sceneId: 6,
    difficulty: "Hard",
    title: "Catch Criminal",
    prompt:
      "Of the 5 suspects, the culprit is the only one at the museum both at 8 PM and at midnight. 3 suspects were only there at 8 PM, and 1 was only there at midnight.\n" +
      "How many suspects were there at BOTH times?",
    answer: "1",
    hints: [
      "Add the suspects only at 8 PM and only at midnight: 3 + 1 = 4.",
      "Subtract that from the total number of suspects: 5 − 4 = 1.",
      "Only 1 suspect fits both times — that's the culprit.",
    ],
  },

  {
    id: 31,
    sceneId: 7,
    difficulty: "Easy",
    title: "Fix Broken Clock",
    prompt: "A broken clock gains 3 minutes every real hour, currently showing the correct time.\nHow many minutes fast will it be after 8 real hours?",
    answer: "24",
    hints: ["Multiply the gain per hour by the number of hours.", "3 minutes × 8 hours.", "3 × 8 = 24 minutes fast."],
  },
  {
    id: 32,
    sceneId: 7,
    difficulty: "Easy-Medium",
    title: "Restore Timeline",
    prompt: "History has 5 key events that must occur in order, each exactly 10 years apart. The FIRST event happens in 1850.\nWhat year does the LAST (5th) event happen?",
    answer: "1890",
    hints: ["There are 4 gaps between the 5 events, each 10 years.", "4 × 10 = 40 years after the first event.", "1850 + 40 = 1890."],
  },
  {
    id: 33,
    sceneId: 7,
    difficulty: "Medium",
    title: "Solve Paradox",
    prompt: "What goes forward but never backward, and cannot be paused, rewound, or stopped by anyone?",
    answer: "TIME",
    hints: ["Think about what a time machine is trying to control.", "It always moves in one direction only.", "The answer is TIME."],
  },
  {
    id: 34,
    sceneId: 7,
    difficulty: "Medium-Hard",
    title: "Collect Time Crystals",
    prompt: "You need 5 time crystals to power the machine. You have collected 60% of them.\nHow many MORE crystals do you need?",
    answer: "2",
    hints: ["Work out how many crystals 60% of 5 represents.", "60% of 5 is 3.", "5 − 3 = 2 more crystals needed."],
  },
  {
    id: 35,
    sceneId: 7,
    difficulty: "Hard",
    title: "Return Home",
    prompt:
      "FINAL COORDINATES — enter the 4-digit year to return home.\n" +
      "✓ Your own era: between 2020 and 2030\n" +
      "✓ It's an even number\n" +
      "✓ Its digits add up to 8",
    answer: "2024",
    hints: [
      "List the even years from 2020 to 2030: 2020, 2022, 2024, 2026, 2028, 2030.",
      "Add up the digits of each and look for the one that equals 8.",
      "2024 → 2+0+2+4 = 8 — that's the year.",
    ],
  },
];

export const QUESTION_BANK: QuestionDefinition[] = [...SEED_QUESTIONS, ...GENERATED_QUESTIONS];

/** The reasoning behind a question's answer, shown after it's solved or
 * revealed. Uses the hand-written explanation when present, otherwise falls
 * back to the hint trail — which already walks through the logic step by
 * step, ending on the exact calculation or reasoning that gives the answer. */
export function getExplanation(question: QuestionDefinition): string {
  return question.explanation ?? question.hints.join(" ");
}

/** Picks one random question matching a slot's scene + difficulty. Falls
 * back across the whole scene, then the whole bank, if a pool is ever empty
 * (e.g. before the full bank has been loaded in) so a slot never has nothing
 * to show. */
export function pickRandomQuestion(sceneId: number, difficulty: QuestionDifficulty): QuestionDefinition {
  const exact = QUESTION_BANK.filter((q) => q.sceneId === sceneId && q.difficulty === difficulty);
  const pool = exact.length > 0 ? exact : QUESTION_BANK.filter((q) => q.sceneId === sceneId);
  const finalPool = pool.length > 0 ? pool : QUESTION_BANK;
  return finalPool[Math.floor(Math.random() * finalPool.length)];
}

export const SCENES: SceneDefinition[] = [
  {
    id: 1,
    tierId: 1,
    name: "Haunted Mansion",
    icon: "👻",
    slug: "haunted",
    narrative: "You're locked inside a haunted mansion at midnight. Solve each ghostly task to make your way to the front door.",
    floatingEmojis: ["👻", "🕯️", "🕸️", "🦇"],
    levelIds: [1, 2, 3, 4, 5],
  },
  {
    id: 2,
    tierId: 1,
    name: "Pirate Ship",
    icon: "🏴‍☠️",
    slug: "pirate",
    narrative: "You've slipped aboard a pirate ship at anchor. Cross the deck and reach open water before the crew wakes.",
    floatingEmojis: ["🏴‍☠️", "⚓", "🦜", "🌊"],
    levelIds: [6, 7, 8, 9, 10],
  },
  {
    id: 3,
    tierId: 2,
    name: "Space Station",
    icon: "🛰️",
    slug: "Space",
    narrative: "Alarms blare aboard a drifting space station. Repair each system before life support fails.",
    floatingEmojis: ["🛰️", "👨‍🚀", "⭐", "🚀"],
    levelIds: [11, 12, 13, 14, 15],
  },
  {
    id: 4,
    tierId: 2,
    name: "Jungle Adventure",
    icon: "🌴",
    slug: "jungle",
    narrative: "You're deep in the jungle chasing a legend. Cross the bridge, outsmart the temple, and find the golden idol.",
    floatingEmojis: ["🌴", "🐒", "🦜", "🌿"],
    levelIds: [16, 17, 18, 19, 20],
  },
  {
    id: 5,
    tierId: 3,
    name: "Cyber City",
    icon: "🌆",
    slug: "cyber",
    narrative: "Cyber City has gone dark under a rogue AI's control. Take back each system before the whole grid goes offline.",
    floatingEmojis: ["🤖", "💻", "🔌", "🌆"],
    levelIds: [21, 22, 23, 24, 25],
  },
  {
    id: 6,
    tierId: 3,
    name: "Detective Mystery",
    icon: "🕵️",
    slug: "detective",
    narrative: "A jewel has vanished from the museum. Follow the clues and unmask the culprit before they slip away.",
    floatingEmojis: ["🔍", "🕵️", "📋", "🗝️"],
    levelIds: [26, 27, 28, 29, 30],
  },
  {
    id: 7,
    tierId: 3,
    name: "Time Travel",
    icon: "⏳",
    slug: "time",
    narrative: "A malfunctioning time machine has scattered pieces of the timeline. Repair each fracture before history unravels.",
    floatingEmojis: ["⏳", "🌀", "🕰️", "✨"],
    levelIds: [31, 32, 33, 34, 35],
  },
];

export const TIERS: TierDefinition[] = [
  { id: 1, name: "Medium-Easy", sceneIds: [1, 2] },
  { id: 2, name: "Medium", sceneIds: [3, 4] },
  { id: 3, name: "Hard", sceneIds: [5, 6, 7] },
];

export function getSceneForLevel(levelId: number): SceneDefinition | undefined {
  return SCENES.find((s) => s.levelIds.includes(levelId));
}

export function getTierForScene(sceneId: number): TierDefinition | undefined {
  return TIERS.find((t) => t.sceneIds.includes(sceneId));
}

/** Next scene in overall order, regardless of tier — callers check tierId to
 * detect a tier boundary. */
export function getNextScene(sceneId: number): SceneDefinition | undefined {
  const index = SCENES.findIndex((s) => s.id === sceneId);
  return index === -1 ? undefined : SCENES[index + 1];
}

export function getNextTier(tierId: number): TierDefinition | undefined {
  const index = TIERS.findIndex((t) => t.id === tierId);
  return index === -1 ? undefined : TIERS[index + 1];
}

export type SceneStatus = "solved" | "current" | "locked";

/** Per-scene status derived from the campaign store's solved/revealed/
 * unlocked level ids — shared by every screen that needs to show scene
 * progression, so the "solved means every task in the scene is finished"
 * / "locked means its first task isn't unlocked yet" rules only live in one
 * place. A task finished by giving up and revealing the answer counts the
 * same as a real solve here — the rest of the game already treats reveal as
 * terminal (it unlocks the next scene, ends the attempt, lets you Continue),
 * so a scene finished that way must still register as "solved" or the hub's
 * leap animation never fires even though the player has moved on. */
export function getSceneStatuses(
  solvedLevelIds: number[],
  unlockedLevelIds: number[],
  revealedLevelIds: number[] = [],
): Array<{ scene: SceneDefinition; status: SceneStatus; solvedCount: number }> {
  return SCENES.map((scene) => {
    const solvedCount = scene.levelIds.filter((id) => solvedLevelIds.includes(id) || revealedLevelIds.includes(id)).length;
    const solved = solvedCount === scene.levelIds.length;
    const reachable = unlockedLevelIds.includes(scene.levelIds[0]);
    const status: SceneStatus = solved ? "solved" : reachable ? "current" : "locked";
    return { scene, status, solvedCount };
  });
}
