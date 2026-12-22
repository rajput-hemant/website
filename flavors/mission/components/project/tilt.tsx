"use client";

import * as React from "react";

/** Degrees of tilt at the edge of the object. */
const MAX = 16;

/**
 * Tilts its child in 3D toward the pointer, and lays it back on leave. On
 * touch, a sideways drag turns it (`touch-action: pan-y`, so a vertical
 * swipe always scrolls the page), and while it is on screen scrolling
 * rocks it gently forward and back with its place in the viewport. The
 * angles are written as CSS variables straight to the element: no React
 * render, no frame loop, so a still page does nothing (scroll events only
 * arrive while the page moves). With motion off it holds a fixed
 * three-quarter tilt, so the relief still reads.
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
    // Touch: the scroll position rocks the patch while it is in view.
    const coarse = matchMedia("(pointer: coarse)");
    let dragging = false;
    const scrolled = () => {
      if (dragging || still()) return;
      const r = el.getBoundingClientRect();
      const c = ((r.top + r.height / 2) / innerHeight) * 2 - 1;
      set(0.25, Math.max(-1, Math.min(1, c)) * 0.7);
    };
    const seen = new IntersectionObserver(([entry]) => {
      if (entry?.isIntersecting && coarse.matches) {
        window.addEventListener("scroll", scrolled, { passive: true });
        scrolled();
      } else window.removeEventListener("scroll", scrolled);
    });
    seen.observe(el);
    const down = (e: PointerEvent) => {
      if (e.pointerType === "touch") dragging = true;
    };
    const up = () => {
      dragging = false;
      if (coarse.matches) scrolled();
      else rest();
    };
    rest();
    el.addEventListener("pointerdown", down);
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerleave", up);
    el.addEventListener("pointercancel", up);
    el.addEventListener("pointerup", up);
    return () => {
      seen.disconnect();
      window.removeEventListener("scroll", scrolled);
      el.removeEventListener("pointerdown", down);
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerleave", up);
      el.removeEventListener("pointercancel", up);
      el.removeEventListener("pointerup", up);
    };
  }, []);
  return (
    <div ref={ref} aria-hidden className={className}>
      {children}
    </div>
  );
}
