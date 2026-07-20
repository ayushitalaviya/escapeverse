import type { RoomDefinition, ServerPuzzle } from "./types";

type MockRoom = { definition: RoomDefinition; puzzles: ServerPuzzle[] };

// Deterministic fallback content used whenever OPENAI_API_KEY isn't
// configured, so the full room flow (explore → solve → unlock → escape) is
// playable from the very first `npm run dev`, no external services required.
// Each builder below is self-contained and hand-verified to have exactly one
// solution per puzzle; buildMockRoom() below picks one at random per call so
// replaying without an API key still varies.

function buildSpaceStationRoom(): MockRoom {
  const definition: RoomDefinition = {
    theme: "Derelict Space Station",
    briefing:
      "You wake up inside an abandoned space station. Oxygen remaining: 18 minutes. " +
      "The AI controlling the station has gone rogue. Escape before oxygen reaches zero.",
    timerLabel: "Oxygen remaining",
    areas: [
      {
        id: "control_room",
        name: "Control Room",
        description:
          "Flickering emergency lights. A mainframe terminal blinks OVERRIDE REQUIRED.",
        isStart: true,
        entryDoorIds: [],
      },
      {
        id: "maintenance_bay",
        name: "Maintenance Bay",
        description:
          "Loose panels and dead drones line the walls. A disabled security drone's terminal " +
          "blinks RESET CODE REQUIRED.",
        entryDoorIds: ["door_maintenance"],
      },
      {
        id: "airlock",
        name: "Airlock",
        description: "An escape pod waits behind reinforced blast doors.",
        isExit: true,
        entryDoorIds: ["door_airlock"],
      },
    ],
    doors: [
      { id: "door_maintenance", name: "Maintenance Hatch", leadsToAreaId: "maintenance_bay", startsLocked: true },
      { id: "door_airlock", name: "Airlock Door", leadsToAreaId: "airlock", startsLocked: true },
    ],
    npcs: [],
    endings: [
      {
        id: "escaped_pod",
        kind: "success",
        title: "Escape Velocity",
        narrative:
          "You override the airlock and drift into the escape pod as the station's reactor " +
          "finally goes dark behind you. You made it out.",
      },
      {
        id: "oxygen_out",
        kind: "failure",
        title: "Lights Out",
        narrative: "The oxygen counter hits zero. The station falls silent.",
      },
    ],
  };

  const puzzles: ServerPuzzle[] = [
    {
      id: "mainframe_password",
      type: "PASSWORD",
      areaId: "control_room",
      unlocksDoorId: "door_maintenance",
      prompt:
        "MAINFRAME ACCESS — enter the override password.\n" +
        "✓ Contains 8 letters\n" +
        "✓ Its digits are all prime numbers\n" +
        "✓ Ends with Z",
      answerFormat: "text",
      solution: { kind: "text", answer: "NOVA357Z" },
      hints: [
        "It's exactly 8 characters long.",
        "The digits are prime: 3, 5, and 7.",
        "It starts with the call-sign \"NOVA\" and ends with \"Z\".",
      ],
    },
    {
      id: "drone_reset_code",
      type: "LOGIC",
      areaId: "maintenance_bay",
      unlocksDoorId: "door_airlock",
      prompt:
        "SECURITY OVERRIDE — the drone's core holds a 4-digit reset code.\n" +
        "✓ The four digits add up to 16\n" +
        "✓ The first digit is exactly double the last digit\n" +
        "✓ The second and third digits are equal to each other\n" +
        "✓ The first digit is the largest digit in the code",
      answerFormat: "text",
      solution: { kind: "text", answer: "8224" },
      hints: [
        "Start with the double relationship: first digit = 2 × last digit.",
        "The middle two digits are twins — find a pair where everything still sums to 16.",
        "The code is 8-2-2-4.",
      ],
    },
  ];

  return { definition, puzzles };
}

function buildCursedLibraryRoom(): MockRoom {
  const definition: RoomDefinition = {
    theme: "The Cursed Archive",
    briefing:
      "You're trapped inside a library after hours. The archive seal will reactivate soon, " +
      "trapping you inside forever. Find your way out before it does.",
    timerLabel: "Time until the seal reactivates",
    areas: [
      {
        id: "reading_hall",
        name: "Reading Hall",
        description:
          "Dusty shelves surround a locked archive door engraved with strange shifted letters.",
        isStart: true,
        entryDoorIds: [],
      },
      {
        id: "archive",
        name: "Archive",
        description: "Ancient tomes line the walls. A terminal hums beside the sealed exit.",
        entryDoorIds: ["door_archive"],
      },
      {
        id: "exit_hall",
        name: "Exit Hall",
        description: "Moonlight spills through the doorway. Freedom is one step away.",
        isExit: true,
        entryDoorIds: ["door_exit"],
      },
    ],
    doors: [
      { id: "door_archive", name: "Archive Seal", leadsToAreaId: "archive", startsLocked: true },
      { id: "door_exit", name: "Exit Door", leadsToAreaId: "exit_hall", startsLocked: true },
    ],
    npcs: [],
    endings: [
      {
        id: "escaped_library",
        kind: "success",
        title: "Out Into the Night",
        narrative:
          "The exit door swings open and cool night air rushes in. You slip out before the " +
          "seal reactivates, leaving the archive's secrets behind.",
      },
      {
        id: "sealed_in",
        kind: "failure",
        title: "Sealed Within",
        narrative: "The archive seal reactivates with a heavy thud. You are trapped among the silent shelves.",
      },
    ],
  };

  const puzzles: ServerPuzzle[] = [
    {
      id: "archive_cipher",
      type: "CAESAR_CIPHER",
      areaId: "reading_hall",
      unlocksDoorId: "door_archive",
      prompt:
        "ARCHIVE SEAL — the password is a word shifted forward by 3 letters (Caesar cipher):\n" +
        "FURVVLQJ\n" +
        "Decode it and enter the plaintext word.",
      answerFormat: "text",
      solution: { kind: "text", answer: "CROSSING" },
      hints: [
        "Caesar ciphers shift every letter by a fixed amount — this one shifted forward by 3 to encrypt, so shift backward by 3 to decode.",
        "The first letter, F, decodes to C.",
        "The word is CROSSING.",
      ],
    },
    {
      id: "exit_sequence",
      type: "PATTERN",
      areaId: "archive",
      unlocksDoorId: "door_exit",
      prompt:
        "EXIT PANEL — the archive terminal shows a number sequence:\n" +
        "2, 4, 8, 16, 32, ...\n" +
        "Enter the next THREE numbers (comma-separated).",
      answerFormat: "sequence",
      solution: { kind: "sequence", answer: ["64", "128", "256"] },
      hints: [
        "Look at how each number relates to the one before it.",
        "Each number is double the previous one.",
        "The next three numbers are 64, 128, 256.",
      ],
    },
  ];

  return { definition, puzzles };
}

function buildVaultHeistRoom(): MockRoom {
  const definition: RoomDefinition = {
    theme: "Midnight Vault Heist",
    briefing:
      "You're a thief locked inside a bank vault after a botched job. Security will return " +
      "any minute. Crack the vault open and vanish before they catch you.",
    timerLabel: "Time until security returns",
    areas: [
      {
        id: "vault_floor",
        name: "Vault Floor",
        description:
          "Stacks of currency surround a heavy vault door with a blinking keypad.",
        isStart: true,
        entryDoorIds: [],
      },
      {
        id: "server_room",
        name: "Server Room",
        description: "Blinking servers hum quietly. An intercom crackles with a coded message.",
        entryDoorIds: ["door_server"],
      },
      {
        id: "loading_dock",
        name: "Loading Dock",
        description: "A delivery truck idles just outside the open dock door.",
        isExit: true,
        entryDoorIds: ["door_dock"],
      },
    ],
    doors: [
      { id: "door_server", name: "Server Room Door", leadsToAreaId: "server_room", startsLocked: true },
      { id: "door_dock", name: "Dock Release", leadsToAreaId: "loading_dock", startsLocked: true },
    ],
    npcs: [],
    endings: [
      {
        id: "clean_getaway",
        kind: "success",
        title: "Clean Getaway",
        narrative:
          "You slip through the loading dock and vanish into the night, the vault's alarm blaring uselessly behind you.",
      },
      {
        id: "caught_red_handed",
        kind: "failure",
        title: "Caught Red-Handed",
        narrative: "Security floods back onto the vault floor. There's nowhere left to run.",
      },
    ],
  };

  const puzzles: ServerPuzzle[] = [
    {
      id: "vault_keypad",
      type: "MATH",
      areaId: "vault_floor",
      unlocksDoorId: "door_server",
      prompt:
        "VAULT KEYPAD — enter the 4-digit code.\n" +
        "✓ Between 2000 and 3000\n" +
        "✓ All digits are even\n" +
        "✓ No digit repeats\n" +
        "✓ It's a multiple of 7\n" +
        "✓ The hundreds digit is the smallest of the last three digits",
      answerFormat: "text",
      solution: { kind: "text", answer: "2086" },
      hints: [
        "The code starts with 2 — it's between 2000 and 3000, with every remaining digit even and distinct.",
        "Only a few even, distinct, multiple-of-7 combinations exist — the last clue about the hundreds digit picks out just one.",
        "The code is 2086.",
      ],
    },
    {
      id: "dock_morse",
      type: "MORSE_CODE",
      areaId: "server_room",
      unlocksDoorId: "door_dock",
      prompt:
        "DOCK RELEASE — the intercom crackles out a code in Morse (letters separated by spaces):\n" +
        ". -..- .. -\n" +
        "Decode the word and enter it as your answer.",
      answerFormat: "text",
      solution: { kind: "text", answer: "EXIT" },
      hints: [
        "Morse dots and dashes each represent a letter — decode one letter at a time.",
        "The first letter is a single dot: E.",
        "The word is EXIT.",
      ],
    },
  ];

  return { definition, puzzles };
}

const MOCK_ROOM_BUILDERS = [buildSpaceStationRoom, buildCursedLibraryRoom, buildVaultHeistRoom];

// Shuffle-bag: draws every builder once (in random order) before any repeat,
// so back-to-back "Generate room" clicks don't hand back a room you just
// solved. Refills and reshuffles once exhausted. Module-level state is fine
// here — it's dev-only fallback content, not per-player game state.
let bag: (() => MockRoom)[] = [];
let lastDrawn: (() => MockRoom) | undefined;

function refillBag() {
  const shuffled = [...MOCK_ROOM_BUILDERS];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  // buildMockRoom draws via pop(), so the next draw is the LAST element here.
  // Swap it away from lastDrawn so a bag boundary can't produce two in a row.
  const end = shuffled.length - 1;
  if (lastDrawn && shuffled[end] === lastDrawn && shuffled.length > 1) {
    [shuffled[end], shuffled[end - 1]] = [shuffled[end - 1], shuffled[end]];
  }
  bag = shuffled;
}

export function buildMockRoom(): MockRoom {
  if (bag.length === 0) refillBag();
  const builder = bag.pop()!;
  lastDrawn = builder;
  return builder();
}
