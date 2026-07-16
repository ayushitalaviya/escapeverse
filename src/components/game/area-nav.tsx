"use client";

import { Button } from "@/components/ui/button";
import { isAreaReachable } from "@/lib/game/engine";
import type { GameState, RoomDefinition } from "@/lib/game/types";

export function AreaNav({
  room,
  state,
  pending,
  onMove,
}: {
  room: RoomDefinition;
  state: GameState;
  pending: boolean;
  onMove: (areaId: string) => void;
}) {
  const otherAreas = room.areas.filter((a) => a.id !== state.currentAreaId);
  if (otherAreas.length === 0) return null;

  return (
    <div className="flex flex-wrap gap-2">
      {otherAreas.map((area) => {
        const reachable = isAreaReachable(room, state, area.id);
        return (
          <Button
            key={area.id}
            variant={reachable ? "default" : "outline"}
            size="sm"
            disabled={!reachable || pending}
            onClick={() => onMove(area.id)}
            title={reachable ? undefined : "Locked — unlock the connecting door first"}
          >
            {reachable ? "→ " : "🔒 "}
            {area.name}
          </Button>
        );
      })}
    </div>
  );
}
