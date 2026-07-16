import type { RoomDefinition, ServerPuzzle } from "./types";

// Deterministic fallback content used whenever OPENAI_API_KEY isn't
// configured, so the full room flow (explore → solve → unlock → escape) is
// playable from the very first `npm run dev`, no external services required.
// Mirrors the "abandoned space station" example from the game design brief.
export function buildMockRoom(): { definition: RoomDefinition; puzzles: ServerPuzzle[] } {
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
          "Loose panels and dead drones line the walls. A security unit blocks the far door.",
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
      {
        id: "door_maintenance",
        name: "Maintenance Hatch",
        leadsToAreaId: "maintenance_bay",
        startsLocked: true,
      },
      {
        id: "door_airlock",
        name: "Airlock Door",
        leadsToAreaId: "airlock",
        startsLocked: true,
      },
    ],
    npcs: [
      {
        id: "aria7",
        name: "ARIA-7",
        areaId: "maintenance_bay",
        persona:
          "A rigid but reasonable station security drone enforcing lockdown protocol. " +
          "It only stands down for a specific, logical argument that references the oxygen " +
          "emergency and station safety protocol. It refuses vague, aggressive, or off-topic " +
          "attempts, and stays firm unless truly persuaded.",
        greeting: "HALT. Airlock access is restricted during lockdown. State your case.",
        unlocksDoorId: "door_airlock",
      },
    ],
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
  ];

  return { definition, puzzles };
}
