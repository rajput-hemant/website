"use client";

import * as React from "react";

/** Spring of the scroll on its cord: stiffness, damping, and when it is at rest. */
const STIFF = 18;
const DAMP = 3.2;
const REST = 0.002;
/** Degrees of swing per px/ms of pointer speed, and the most it will take. */
const PUSH = 0.9;
const MAX = 1.6;

/**
 * The scroll's own element, swaying from its hook when the pointer passes
 * near it: each pass gives it a push in the pointer's direction, and a
 * damped spring brings it back, in 3D (it turns a little as it swings).
 * The loop runs only while it swings and stops at rest; with motion off or
 * a coarse pointer nothing moves.
 */
export function Sway({
  children,
  ...props
}: React.HTMLAttributes<HTMLElement>) {
  const ref = React.useRef<HTMLElement>(null);
  React.useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const root = document.documentElement;
    if (!matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    let angle = 0;
    let velocity = 0;
    let frame = 0;
    let last = 0;
    let lastX = 0;
    let lastT = 0;
    const write = () => {
      el.style.setProperty("--sway", `${angle.toFixed(3)}deg`);
    };
    const step = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000 || 0.016);
      last = now;
      velocity += (-STIFF * angle - DAMP * velocity) * dt;
      angle += velocity * dt;
      if (Math.abs(angle) < REST && Math.abs(velocity) < REST) {
        angle = 0;
        velocity = 0;
        write();
        frame = 0;
        return;
      }
      write();
      frame = requestAnimationFrame(step);
    };
    const move = (e: PointerEvent) => {
      if (root.dataset.motion !== "on" || e.pointerType !== "mouse") return;
      const now = performance.now();
      const dt = now - lastT;
      const dx = e.clientX - lastX;
      lastX = e.clientX;
      lastT = now;
      if (dt <= 0 || dt > 80) return;
      velocity = Math.max(
        -MAX * 4,
        Math.min(MAX * 4, velocity + (dx / dt) * PUSH)
      );
      if (!frame) {
        last = now;
        frame = requestAnimationFrame(step);
      }
    };
    const area = el.parentElement ?? el;
    area.addEventListener("pointermove", move, { passive: true });
    return () => {
      area.removeEventListener("pointermove", move);
      if (frame) cancelAnimationFrame(frame);
      el.style.removeProperty("--sway");
    };
  }, []);
  return (
    <article ref={ref} {...props}>
      {children}
    </article>
  );
}
