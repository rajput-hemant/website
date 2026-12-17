"use client";

import * as React from "react";
import { LOUPE_PX } from "@/flavors/calibre/lib/scene/poses";

/**
 * The loupe's brass ring and graduations, in HTML over the case's pane,
 * following a mouse. The magnified movement inside it is drawn by the
 * scene (a second, narrow view of the same movement); this is only its
 * rim. It shows once the scene is live, never for touch, and never moves
 * anything else, so an idle page paints nothing.
 */
export function LoupeRing() {
  const ref = React.useRef<HTMLSpanElement>(null);
  React.useEffect(() => {
    const ring = ref.current;
    const pane = ring?.parentElement;
    if (!ring || !pane) return;
    const move = (e: PointerEvent) => {
      if (e.pointerType === "touch" || e.buttons !== 0) {
        ring.removeAttribute("data-on");
        return;
      }
      if (!pane.querySelector("[data-scene-live]")) return;
      const box = pane.getBoundingClientRect();
      ring.style.translate = `${(e.clientX - box.left).toFixed(1)}px ${(e.clientY - box.top).toFixed(1)}px`;
      ring.setAttribute("data-on", "");
    };
    const leave = () => ring.removeAttribute("data-on");
    pane.addEventListener("pointermove", move, { passive: true });
    pane.addEventListener("pointerleave", leave);
    return () => {
      pane.removeEventListener("pointermove", move);
      pane.removeEventListener("pointerleave", leave);
    };
  }, []);
  return (
    <span
      ref={ref}
      aria-hidden
      className="loupe-ring"
      style={{ width: LOUPE_PX, height: LOUPE_PX, margin: -LOUPE_PX / 2 }}
    />
  );
}
