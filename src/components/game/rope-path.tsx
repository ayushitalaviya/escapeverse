"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";

export type RopeNode = {
  id: number;
  icon: string;
  label: string;
  href: string;
  state: "solved" | "current" | "locked";
  /** Optional small caption under the label, e.g. a tier name. */
  caption?: string;
  /** Shown in a tooltip when a locked node is clicked, e.g. "Complete X to unlock". */
  lockedHint?: string;
};

// Renders a winding rope (two overlaid strokes: a thick base + a dashed
// lighter overlay to fake a twisted-rope texture) connecting a row of room
// nodes, alternating above/below the centerline so it reads as a path
// winding room to room rather than a flat list. The whole thing is laid out
// at a natural (unscaled) size, then uniformly scaled down via a measured
// ResizeObserver so it always fits the available width — no scrollbar, no
// cropped circles, regardless of node count or screen size.
export function RopePath({ nodes, compact = false }: { nodes: RopeNode[]; compact?: boolean }) {
  const nodeSize = compact ? 56 : 76;
  const gapX = compact ? 92 : 130;
  const amplitude = compact ? 18 : 34;
  // Labels can be wider than the circle (max-w-[5.5rem] = 88px), and solved/
  // current nodes have a glow shadow that bleeds past the circle's own edge —
  // the edge padding has to clear whichever of those is largest, with a
  // generous safety margin rather than a tight fit, or the first/last node's
  // glow or label reads as clipped.
  const paddingX = Math.max(nodeSize / 2 + 40, 64);
  const hasCaption = nodes.some((n) => n.caption);
  // Extra top margin so the "solved" checkmark badge — offset above the
  // circle's own edge — never brushes the clipped container boundary.
  const topPad = 40;
  const bottomPad = compact ? 22 : hasCaption ? 40 : 26;

  const width = gapX * Math.max(nodes.length - 1, 0) + paddingX * 2;
  const height = nodeSize + amplitude * 2 + topPad + bottomPad;
  const midY = topPad + nodeSize / 2 + amplitude;

  const points = nodes.map((_, i) => ({
    x: paddingX + i * gapX,
    y: midY + (i % 2 === 0 ? -amplitude : amplitude),
  }));

  const segments = points.slice(1).map((p1, i) => {
    const p0 = points[i];
    const cx1 = p0.x + gapX / 2;
    const cx2 = p1.x - gapX / 2;
    const d = `M ${p0.x} ${p0.y} C ${cx1} ${p0.y}, ${cx2} ${p1.y}, ${p1.x} ${p1.y}`;
    // A segment reads as "open" — part of the golden trail you've already
    // walked or are standing on — only once BOTH ends are reached, so the
    // gold path is continuous from the very first room up to wherever you
    // currently are, with no gaps or lone lit segments.
    const open = nodes[i].state !== "locked" && nodes[i + 1].state !== "locked";
    return { d, open, key: `${nodes[i].id}-${nodes[i + 1].id}` };
  });

  const containerRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);
  const [activeHint, setActiveHint] = useState<number | null>(null);
  const [shake, setShake] = useState<{ id: number; nonce: number } | null>(null);

  // Never shrink past this — below it, node circles and labels become too
  // small to read or tap accurately. Once the container is narrower than
  // that, stop shrinking further and let the horizontal scroll (below)
  // take over instead, rather than scaling into illegibility.
  const MIN_SCALE = 0.55;

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const update = () => setScale(Math.max(MIN_SCALE, Math.min(1, el.clientWidth / width)));
    update();
    const observer = new ResizeObserver(update);
    observer.observe(el);
    return () => observer.disconnect();
  }, [width]);

  return (
    // Auto-scale (via the ResizeObserver above) is the primary fit mechanism,
    // but it can only ever shrink content — it never grows it and there's no
    // hard guarantee it has measured correctly by first paint. So this stays
    // horizontally scrollable (scrollbar hidden) as a safety net: if scale
    // is ever off, content is reachable by scroll instead of silently
    // clipped off-screen.
    <div
      ref={containerRef}
      className="w-full overflow-x-auto overflow-y-visible [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      style={{ height: height * scale + 16 }}
    >
      <div
        // origin-top-left (not origin-top/center): once MIN_SCALE stops
        // shrinking content to fully fit, this box can be wider than its
        // scroll container. A center transform-origin would shrink it
        // toward the middle, shifting node 0 away from the scrollable
        // area's left edge and hiding most nodes off-screen by default.
        // Anchoring to the top-left keeps node 0 at the true left edge, so
        // scrolling right reveals the rest of the nodes in natural order.
        className="relative mx-auto origin-top-left"
        style={{ width, height, transform: `scale(${scale})` }}
      >
        <svg width={width} height={height} className="absolute inset-0" aria-hidden>
          <defs>
            <filter id="rope-gold-glow" x="-50%" y="-50%" width="200%" height="200%">
              <feDropShadow dx="0" dy="0" stdDeviation="3.5" floodColor="#fbbf24" floodOpacity="0.65" />
            </filter>
          </defs>
          {segments.map((seg) => (
            <g key={seg.key} opacity={seg.open ? 1 : 0.35} filter={seg.open ? "url(#rope-gold-glow)" : undefined}>
              <path d={seg.d} stroke={seg.open ? "#b8790f" : "#57534e"} strokeWidth={compact ? 7 : 9} strokeLinecap="round" fill="none" />
              <path
                d={seg.d}
                stroke={seg.open ? "#ffd77a" : "#78716c"}
                strokeWidth={compact ? 2.5 : 3.5}
                strokeDasharray="9 9"
                strokeLinecap="round"
                fill="none"
              />
            </g>
          ))}
        </svg>

        {nodes.map((node, i) => {
          const { x, y } = points[i];
          const ring =
            node.state === "solved"
              ? "border-emerald-500 bg-emerald-500/15 shadow-[0_0_14px_rgba(16,185,129,0.4)]"
              : node.state === "current"
                ? "border-cyan-400 bg-cyan-400/15"
                : "border-white/15 bg-white/5 opacity-50 grayscale";
          const isLocked = node.state === "locked";
          const isShaking = isLocked && shake?.id === node.id;
          const content = (
            <motion.div
              key={isShaking ? `shake-${shake.nonce}` : "still"}
              className={`relative flex items-center justify-center rounded-full border-2 text-2xl ${ring}`}
              style={{ width: nodeSize, height: nodeSize }}
              // Pulses glow intensity, never element size — a size pulse would
              // periodically grow the circle past its allocated box and risk
              // clipping against the container's edge.
              animate={
                node.state === "current"
                  ? {
                      boxShadow: [
                        "0 0 6px rgba(34,211,238,0.35)",
                        "0 0 18px rgba(34,211,238,0.6)",
                        "0 0 6px rgba(34,211,238,0.35)",
                      ],
                    }
                  : isShaking
                    ? { x: [0, -7, 7, -5, 5, -2, 2, 0] }
                    : {}
              }
              transition={
                node.state === "current" ? { duration: 1.8, repeat: Infinity } : { duration: 0.45, ease: "easeOut" }
              }
            >
              {node.icon}
              {node.state === "solved" && (
                <span className="absolute -right-1 -top-1 flex h-5 w-5 items-center justify-center rounded-full bg-emerald-500 text-[11px]">
                  ✓
                </span>
              )}
            </motion.div>
          );
          // Center-anchoring the tooltip on the node overflows the screen
          // edge for nodes near either end of the row, so anchor those to
          // the node's inner side instead.
          const tooltipAlign = i <= 1 ? "left" : i >= nodes.length - 2 ? "right" : "center";
          const tooltipPositionClass =
            tooltipAlign === "center" ? "left-1/2 -translate-x-1/2" : tooltipAlign === "left" ? "left-2" : "right-2";
          const arrowPositionClass =
            tooltipAlign === "center" ? "left-1/2 -translate-x-1/2" : tooltipAlign === "left" ? "left-4" : "right-4";
          return (
            <div
              key={node.id}
              className="absolute flex -translate-x-1/2 -translate-y-1/2 flex-col items-center gap-1"
              style={{ left: x, top: y }}
            >
              <div className="relative">
                {isLocked ? (
                  <button
                    type="button"
                    onClick={() => {
                      setActiveHint((prev) => (prev === node.id ? null : node.id));
                      setShake({ id: node.id, nonce: (shake?.id === node.id ? shake.nonce : 0) + 1 });
                    }}
                    className="cursor-pointer"
                    aria-label={node.lockedHint ?? `${node.label} is locked`}
                  >
                    {content}
                  </button>
                ) : (
                  <Link href={node.href}>{content}</Link>
                )}

                <AnimatePresence>
                  {isLocked && activeHint === node.id && node.lockedHint && (
                    <motion.div
                      initial={{ opacity: 0, scale: 0.85, y: -6 }}
                      animate={{ opacity: 1, scale: 1, y: 0 }}
                      exit={{ opacity: 0, scale: 0.85, y: -6 }}
                      transition={{ type: "spring", stiffness: 380, damping: 22 }}
                      className={`absolute top-full z-30 mt-3 w-max max-w-[10rem] rounded-lg border border-white/10 bg-neutral-900 px-3 py-2 text-center text-[11px] leading-snug text-foreground/90 shadow-xl ${tooltipPositionClass}`}
                    >
                      <span
                        className={`absolute -top-1 h-2 w-2 rotate-45 border-l border-t border-white/10 bg-neutral-900 ${arrowPositionClass}`}
                      />
                      {node.lockedHint}
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
              <span className="max-w-[5.5rem] text-center text-[11px] leading-tight text-foreground/80">{node.label}</span>
              {node.caption && <span className="text-[10px] text-muted-foreground">{node.caption}</span>}
            </div>
          );
        })}
      </div>
    </div>
  );
}
