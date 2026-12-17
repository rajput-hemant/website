"use client";

import * as React from "react";

/** How far (px) a drag must pull before the drawer opens on release. */
export const PULL_DISTANCE = 140;
const OPEN_AT = 0.35;

export type Spring = { x: number; v: number };

/**
 * One step of a critically damped spring towards `target`. Returns true once
 * it has settled, so the loop stops and an idle page runs no frames.
 */
export function stepSpring(
  s: Spring,
  target: number,
  dt: number,
  stiffness = 260
): boolean {
  const damping = 2 * Math.sqrt(stiffness);
  const a = stiffness * (target - s.x) - damping * s.v;
  s.v += a * dt;
  s.x += s.v * dt;
  if (Math.abs(target - s.x) < 1e-3 && Math.abs(s.v) < 1e-2) {
    s.x = target;
    s.v = 0;
    return true;
  }
  return false;
}

/** Where a drag of `dy` px leaves the pull, 0 (as it was) to 1 (a full pull), with a little give past the end. */
export function pullFor(dy: number): number {
  const t = dy / PULL_DISTANCE;
  if (t <= 0) return Math.max(-0.25, t * 0.5);
  return t <= 1 ? t : 1 + (1 - 1 / (1 + (t - 1)));
}

/** Whether a released pull opens (true), closes (false) or leaves (null) the drawer. */
export function releaseAction(pull: number, open: boolean): boolean | null {
  if (!open && pull >= OPEN_AT) return true;
  if (open && pull <= -0.12) return false;
  return null;
}

/**
 * The drawer's handle. Its drawer is a `<details>`, so a click on the label
 * or Enter opens it with no script; this adds direct manipulation for a
 * pointer: drag the handle down (towards you) to pull the drawer out, up to
 * push it in. The pull is written to `--pull` on the drawer and springs back
 * on release, with a frame loop that runs only while the spring moves.
 * Reduced motion: the drag still opens and closes, nothing springs.
 */
export function DrawerPull() {
  const ref = React.useRef<HTMLSpanElement>(null);
  const spring = React.useRef<Spring>({ x: 0, v: 0 });
  const frame = React.useRef(0);
  const drag = React.useRef<{ id: number; y: number; moved: boolean } | null>(
    null
  );

  const drawer = () => ref.current?.closest("details") ?? null;
  const write = (value: number) =>
    drawer()?.style.setProperty("--pull", value.toFixed(4));

  const settle = () => {
    cancelAnimationFrame(frame.current);
    const still = document.documentElement.dataset.motion !== "on";
    if (still) {
      spring.current = { x: 0, v: 0 };
      write(0);
      return;
    }
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const done = stepSpring(spring.current, 0, dt);
      write(spring.current.x);
      if (!done) frame.current = requestAnimationFrame(tick);
    };
    frame.current = requestAnimationFrame(tick);
  };

  React.useEffect(() => () => cancelAnimationFrame(frame.current), []);

  const onPointerDown = (event: React.PointerEvent<HTMLSpanElement>) => {
    if (event.button !== 0) return;
    cancelAnimationFrame(frame.current);
    drag.current = { id: event.pointerId, y: event.clientY, moved: false };
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const onPointerMove = (event: React.PointerEvent<HTMLSpanElement>) => {
    const d = drag.current;
    if (!d || d.id !== event.pointerId) return;
    const dy = event.clientY - d.y;
    if (Math.abs(dy) > 4) d.moved = true;
    if (!d.moved) return;
    spring.current.x = pullFor(dy);
    spring.current.v = 0;
    write(spring.current.x);
  };

  const onPointerUp = (event: React.PointerEvent<HTMLSpanElement>) => {
    const d = drag.current;
    if (!d || d.id !== event.pointerId) return;
    drag.current = null;
    const details = drawer();
    if (d.moved && details) {
      const next = releaseAction(spring.current.x, details.open);
      if (next !== null) details.open = next;
      // The open state now carries the drawer; the pull springs home.
      if (next === true) spring.current.x = Math.max(0, spring.current.x - 1);
      // Swallow the click the release would send to the summary.
      const swallow = (click: Event) => click.preventDefault();
      details.addEventListener("click", swallow, { capture: true, once: true });
      window.setTimeout(
        () => details.removeEventListener("click", swallow, { capture: true }),
        0
      );
    }
    settle();
  };

  return (
    <span
      ref={ref}
      aria-hidden
      data-cursor="Pull"
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
      className="chest-handle"
    >
      <span className="chest-handle-bar" />
    </span>
  );
}
