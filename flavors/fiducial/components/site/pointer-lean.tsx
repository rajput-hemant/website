"use client";

import * as React from "react";
import { cn } from "@/flavors/fiducial/lib/utils";

import { usePrefersReducedMotion } from "@/components/semantic/use-media-query";
import { useMotionOn } from "@/components/semantic/use-root-data";

/**
 * Leans what it holds toward a mouse resting over it, as a print lifts off
 * the light table under a finger. The lean is written as `--tilt-x` and
 * `--tilt-y` (degrees, registered as not inherited in styles.css) on the
 * `target` inside it, at most once a frame and only when it moves by a
 * tenth of a degree, so a move restyles one element and repaints nothing:
 * the target turns as a composited layer. A `[data-glint]` inside the
 * target, if any, follows the mouse by `translate` alone. Touch, motion
 * off and reduced motion leave it flat; a still page runs nothing.
 */
export function PointerLean({
  children,
  className,
  degrees = 6,
  target,
  as: Tag = "div",
}: {
  children: React.ReactNode;
  className?: string;
  /** The furthest it turns either way. */
  degrees?: number;
  /** The element inside that turns, as a selector. */
  target: string;
  as?: "div" | "section";
}) {
  const motionOn = useMotionOn();
  const reduced = usePrefersReducedMotion();
  const on = motionOn && !reduced;
  const frame = React.useRef(0);
  const next = React.useRef<{
    u: number;
    v: number;
    el: HTMLElement | null;
    glint: boolean;
  }>({ u: 0, v: 0, el: null, glint: false });
  const written = React.useRef({ x: "", y: "" });

  const write = React.useCallback(() => {
    frame.current = 0;
    const { u, v, el, glint: moveGlint } = next.current;
    const turned = el?.querySelector<HTMLElement>(target);
    if (!turned) return;
    const y = `${(Math.round(u * 2 * degrees * 10) / 10).toFixed(1)}deg`;
    const x = `${(Math.round(-v * 2 * degrees * 0.7 * 10) / 10).toFixed(1)}deg`;
    if (x !== written.current.x || y !== written.current.y) {
      written.current = { x, y };
      turned.style.setProperty("--tilt-x", x);
      turned.style.setProperty("--tilt-y", y);
    }
    // Let go, the glint stays where the mouse left it.
    const glint = moveGlint
      ? turned.querySelector<HTMLElement>("[data-glint]")
      : null;
    if (glint)
      glint.style.translate = `${(u * 50).toFixed(1)}% ${(v * 50).toFixed(1)}%`;
  }, [degrees, target]);

  React.useEffect(() => () => cancelAnimationFrame(frame.current), []);

  return (
    <Tag
      className={cn("fd-lean", className)}
      onPointerMove={(event: React.PointerEvent<HTMLElement>) => {
        if (!on || event.pointerType !== "mouse") return;
        const r = event.currentTarget.getBoundingClientRect();
        next.current = {
          u: (event.clientX - r.left) / r.width - 0.5,
          v: (event.clientY - r.top) / r.height - 0.5,
          el: event.currentTarget,
          glint: true,
        };
        if (!frame.current) frame.current = requestAnimationFrame(write);
      }}
      onPointerLeave={(event: React.PointerEvent<HTMLElement>) => {
        cancelAnimationFrame(frame.current);
        frame.current = 0;
        next.current = { u: 0, v: 0, el: event.currentTarget, glint: false };
        write();
      }}
    >
      {children}
    </Tag>
  );
}
