"use client";

import * as React from "react";

/** Degrees of tilt at the edge of the object. */
const MAX = 16;

/**
 * Tilts its child in 3D toward the pointer, or under a finger dragged
 * across it, and lays it back on leave. The angles are written as CSS
 * variables straight to the element: no React render, no frame loop, so a
 * still page does nothing. With motion off it holds a fixed three-quarter
 * tilt, so the relief still reads.
 */
export function Tilt({
  className,
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) {
  const ref = React.useRef<HTMLDivElement>(null);
  React.useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const still = () =>
      document.documentElement.dataset.motion === "off" ||
      matchMedia("(prefers-reduced-motion: reduce)").matches;
    const set = (x: number, y: number) => {
      el.style.setProperty("--tilt-x", `${(-y * MAX).toFixed(2)}deg`);
      el.style.setProperty("--tilt-y", `${(x * MAX).toFixed(2)}deg`);
      el.style.setProperty("--sheen-x", `${(50 + x * 40).toFixed(1)}%`);
      el.style.setProperty("--sheen-y", `${(50 + y * 40).toFixed(1)}%`);
    };
    const move = (e: PointerEvent) => {
      if (still()) return;
      if (e.pointerType === "touch" && e.buttons === 0) return;
      const r = el.getBoundingClientRect();
      const x = Math.max(
        -1,
        Math.min(1, ((e.clientX - r.left) / r.width) * 2 - 1)
      );
      const y = Math.max(
        -1,
        Math.min(1, ((e.clientY - r.top) / r.height) * 2 - 1)
      );
      set(x, y);
    };
    const rest = () => {
      if (still()) set(0.35, -0.3);
      else set(0, 0);
    };
    rest();
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerleave", rest);
    el.addEventListener("pointercancel", rest);
    el.addEventListener("pointerup", rest);
    return () => {
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerleave", rest);
      el.removeEventListener("pointercancel", rest);
      el.removeEventListener("pointerup", rest);
    };
  }, []);
  return (
    <div ref={ref} aria-hidden className={className}>
      {children}
    </div>
  );
}
