"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import type { NpcDefinition, NpcMemory } from "@/lib/game/types";

export function NpcDialogue({
  npc,
  memory,
  pending,
  onSend,
}: {
  npc: NpcDefinition;
  memory: NpcMemory | undefined;
  pending: boolean;
  onSend: (message: string) => void;
}) {
  const [message, setMessage] = useState("");
  const convinced = memory?.convinced ?? false;

  const handleSend = () => {
    if (!message.trim()) return;
    onSend(message);
    setMessage("");
  };

  return (
    <Card className={convinced ? "border-emerald-500/50" : undefined}>
      <CardHeader>
        <CardTitle className="flex items-center justify-between gap-2 text-base">
          <span>{npc.name}</span>
          {convinced && <Badge className="bg-emerald-600">Convinced</Badge>}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="space-y-2 rounded-md bg-muted/50 p-3 text-sm">
          <p className="text-foreground/90">
            <span className="text-muted-foreground">{npc.name}:</span> {npc.greeting}
          </p>
          {memory?.conversation.map((line, i) => (
            <p key={i} className={line.role === "player" ? "text-cyan-300" : "text-foreground/90"}>
              <span className="text-muted-foreground">{line.role === "player" ? "You" : npc.name}:</span>{" "}
              {line.content}
            </p>
          ))}
        </div>

        {!convinced && (
          <div className="flex gap-2">
            <Textarea
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="What do you say?"
              disabled={pending}
              rows={2}
            />
            <Button onClick={handleSend} disabled={pending || !message.trim()}>
              Send
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
