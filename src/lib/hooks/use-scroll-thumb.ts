"use client";

import { useCallback, useEffect, useRef, useState } from "react";

// Native scrollbars can't be fully de-arrowed cross-browser — WebKit lets us
// hide the button pseudo-elements, but Firefox has no CSS hook for it at
// all, so its native scrollbar always keeps its arrow buttons regardless of
// styling. Hiding the native scrollbar everywhere and drawing this thin
// draggable thumb instead is the only way to guarantee zero arrows on every
// browser.
// `margin` insets the thumb's whole travel range from both the top and
// bottom of the container — without it, a thumb spanning the container's
// full height runs straight into its rounded corners and visibly pokes past
// the curved border instead of stopping inside it.
export function useScrollThumb<T extends HTMLElement>(margin = 10) {
  const scrollRef = useRef<T>(null);
  const [thumb, setThumb] = useState({ top: 0, height: 0, visible: false });
  const dragRef = useRef<{ startY: number; startScrollTop: number } | null>(null);

  const update = useCallback(() => {
    const el = scrollRef.current;
    if (!el) return;
    const { scrollTop, scrollHeight, clientHeight } = el;
    if (scrollHeight <= clientHeight + 1) {
      setThumb((t) => (t.visible ? { top: 0, height: 0, visible: false } : t));
      return;
    }
    const trackHeight = Math.max(0, clientHeight - margin * 2);
    const height = Math.max(24, (clientHeight / scrollHeight) * trackHeight);
    const top = margin + (scrollTop / (scrollHeight - clientHeight)) * (trackHeight - height);
    setThumb({ top, height, visible: true });
  }, [margin]);

  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    update();
    el.addEventListener("scroll", update);
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => {
      el.removeEventListener("scroll", update);
      ro.disconnect();
    };
  }, [update]);

  const onThumbPointerDown = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
    const el = scrollRef.current;
    if (!el) return;
    dragRef.current = { startY: e.clientY, startScrollTop: el.scrollTop };
    e.currentTarget.setPointerCapture(e.pointerId);
  }, []);

  const onThumbPointerMove = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
    const el = scrollRef.current;
    const drag = dragRef.current;
    if (!el || !drag) return;
    const { scrollHeight, clientHeight } = el;
    const trackHeight = clientHeight - margin * 2 - thumb.height;
    const scrollableContent = scrollHeight - clientHeight;
    if (trackHeight <= 0 || scrollableContent <= 0) return;
    const deltaY = e.clientY - drag.startY;
    el.scrollTop = drag.startScrollTop + (deltaY / trackHeight) * scrollableContent;
  }, [thumb.height, margin]);

  const onThumbPointerUp = useCallback(() => {
    dragRef.current = null;
  }, []);

  return { scrollRef, thumb, onThumbPointerDown, onThumbPointerMove, onThumbPointerUp };
}
