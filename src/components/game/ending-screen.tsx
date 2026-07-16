"use client";

import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { EndingDefinition } from "@/lib/game/types";

export function EndingScreen({
  ending,
  score,
  escaped,
}: {
  ending: EndingDefinition | undefined;
  score: number | undefined;
  escaped: boolean;
}) {
  return (
    <Card className={escaped ? "border-emerald-500/50" : "border-red-500/50"}>
      <CardHeader>
        <CardTitle className="text-xl">{ending?.title ?? (escaped ? "You escaped." : "Time's up.")}</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <p className="text-foreground/90">{ending?.narrative}</p>
        {score !== undefined && (
          <p className="text-lg">
            Score: <span className="font-mono text-cyan-300">{score}</span>
          </p>
        )}
        <Button nativeButton={false} render={<Link href="/play" />}>
          Play again
        </Button>
      </CardContent>
    </Card>
  );
}
