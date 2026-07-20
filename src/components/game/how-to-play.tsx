"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

const STEPS = [
  { emoji: "🧭", text: "Move: click an area button below to walk there. 🔒 means its door is still locked." },
  { emoji: "🧩", text: "Puzzles: read the clues, type your answer, then press Submit. Stuck? Click \"Request hint\"." },
  { emoji: "💬", text: "Guards (NPCs): there's no fixed answer — write a real, persuasive message and send it." },
  { emoji: "⏱️", text: "Timer: counts down in the corner. Reach the exit area before it hits zero." },
];

export function HowToPlay() {
  const [open, setOpen] = useState(true);

  if (!open) {
    return (
      <Button variant="outline" size="sm" onClick={() => setOpen(true)} className="self-start">
        ❓ How to play
      </Button>
    );
  }

  return (
    <Card className="border-cyan-500/30">
      <CardHeader>
        <CardTitle className="flex items-center justify-between gap-2 text-base">
          <span>How to play</span>
          <Button variant="ghost" size="sm" onClick={() => setOpen(false)}>
            Got it
          </Button>
        </CardTitle>
      </CardHeader>
      <CardContent>
        <ul className="space-y-2 text-sm text-foreground/90">
          {STEPS.map((step) => (
            <li key={step.text} className="flex gap-2">
              <span>{step.emoji}</span>
              <span>{step.text}</span>
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  );
}
