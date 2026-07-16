"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import type { PublicPuzzle } from "@/lib/game/types";

const PUZZLE_TYPE_LABEL: Record<string, string> = {
  PASSWORD: "Password",
  MATH: "Math",
  LOGIC: "Logic",
  MORSE_CODE: "Morse Code",
  CAESAR_CIPHER: "Caesar Cipher",
  PATTERN: "Pattern",
  MEMORY: "Memory",
  IMAGE: "Image",
  SOUND: "Sound",
  QR_CODE: "QR Code",
};

export function PuzzlePanel({
  puzzle,
  solved,
  revealedHints,
  pending,
  onSubmit,
  onHint,
  lastFailed,
}: {
  puzzle: PublicPuzzle;
  solved: boolean;
  revealedHints: string[];
  pending: boolean;
  onSubmit: (input: string | string[]) => void;
  onHint: () => void;
  lastFailed: boolean;
}) {
  const [value, setValue] = useState("");

  const handleSubmit = () => {
    if (!value.trim()) return;
    const input = puzzle.answerFormat === "sequence" ? value.split(",").map((v) => v.trim()) : value;
    onSubmit(input);
  };

  return (
    <Card className={solved ? "border-emerald-500/50" : undefined}>
      <CardHeader>
        <CardTitle className="flex items-center justify-between gap-2 text-base">
          <span>{PUZZLE_TYPE_LABEL[puzzle.type] ?? puzzle.type}</span>
          {solved && <Badge className="bg-emerald-600">Solved</Badge>}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        <p className="whitespace-pre-line text-sm text-foreground/90">{puzzle.prompt}</p>

        {!solved && (
          <>
            <div className="flex gap-2">
              <Input
                value={value}
                onChange={(e) => setValue(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleSubmit()}
                placeholder={puzzle.answerFormat === "sequence" ? "comma, separated, answer" : "Your answer"}
                disabled={pending}
              />
              <Button onClick={handleSubmit} disabled={pending || !value.trim()}>
                Submit
              </Button>
            </div>
            {lastFailed && <p className="text-sm text-red-400">Not quite. Try again.</p>}

            {revealedHints.length > 0 && (
              <ul className="space-y-1 rounded-md bg-muted/50 p-3 text-sm text-muted-foreground">
                {revealedHints.map((hint, i) => (
                  <li key={i}>💡 {hint}</li>
                ))}
              </ul>
            )}

            {revealedHints.length < puzzle.hintsAvailable && (
              <Button variant="ghost" size="sm" onClick={onHint} disabled={pending}>
                Request hint ({revealedHints.length}/{puzzle.hintsAvailable} used)
              </Button>
            )}
          </>
        )}
      </CardContent>
    </Card>
  );
}
