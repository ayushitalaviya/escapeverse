"use client";

import { useEffect, useState } from "react";

// Cached per theme slug so revisiting tasks in the same scene doesn't
// refetch the directory listing every time — just re-randomizes from it.
const fileListCache = new Map<string, Promise<string[]>>();

function getFileList(slug: string): Promise<string[]> {
  let cached = fileListCache.get(slug);
  if (!cached) {
    cached = fetch(`/api/scenes/${slug}`)
      .then((r) => r.json())
      .then((data: { files: string[] }) => data.files ?? [])
      .catch(() => []);
    fileListCache.set(slug, cached);
  }
  return cached;
}

// Picks a random image from whatever actually exists under
// /public/scenes/<slug>/ — falls back to the hand-drawn SVG if that theme
// has no images yet. Callers should pass a `key` that changes with
// slug+taskNumber so this remounts (and re-randomizes) on every task visit.
export function SceneBackdrop({ slug, fallback }: { slug: string; taskNumber: number; fallback: React.ReactNode }) {
  const [src, setSrc] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let cancelled = false;
    getFileList(slug).then((files) => {
      if (cancelled) return;
      if (files.length === 0) {
        setFailed(true);
        return;
      }
      const pick = files[Math.floor(Math.random() * files.length)];
      setSrc(`/scenes/${slug}/${pick}`);
    });
    return () => {
      cancelled = true;
    };
  }, [slug]);

  if (failed) return <>{fallback}</>;

  return (
    <div aria-hidden className="fixed inset-0 -z-20 overflow-hidden bg-neutral-950">
      {/* eslint-disable-next-line @next/next/no-img-element -- dynamic filename from an API listing, not a known static import */}
      {src && <img src={src} alt="" className="h-full w-full object-cover" onError={() => setFailed(true)} />}
      <div className="absolute inset-0 bg-gradient-to-b from-black/25 via-black/45 to-black/80" />
    </div>
  );
}
