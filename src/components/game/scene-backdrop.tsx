"use client";

import { useState } from "react";

const EXTENSIONS = ["jpeg", "jpg", "png", "webp"];

// Tries /scenes/<slug>/<taskNumber>.jpeg, then .jpg/.png/.webp, then falls
// back to the hand-drawn SVG so nothing breaks for a task that doesn't have
// an image yet. Callers should pass a `key` that changes with slug+taskNumber
// so this remounts (and resets its fallback-chain state) on every task.
export function SceneBackdrop({
  slug,
  taskNumber,
  fallback,
}: {
  slug: string;
  taskNumber: number;
  fallback: React.ReactNode;
}) {
  const [extIndex, setExtIndex] = useState(0);
  const [allFailed, setAllFailed] = useState(false);

  if (allFailed) return <>{fallback}</>;

  return (
    <div aria-hidden className="fixed inset-0 -z-20 overflow-hidden bg-neutral-950">
      {/* eslint-disable-next-line @next/next/no-img-element -- arbitrary user-supplied filenames/extensions, not a known static import */}
      <img
        src={`/scenes/${slug}/${taskNumber}.${EXTENSIONS[extIndex]}`}
        alt=""
        className="h-full w-full object-cover"
        onError={() => {
          if (extIndex < EXTENSIONS.length - 1) setExtIndex((i) => i + 1);
          else setAllFailed(true);
        }}
      />
      <div className="absolute inset-0 bg-gradient-to-b from-black/25 via-black/45 to-black/80" />
    </div>
  );
}
