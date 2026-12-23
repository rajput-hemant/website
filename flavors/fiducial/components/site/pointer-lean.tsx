"use client";

import * as React from "react";
import { cn } from "@/flavors/fiducial/lib/utils";

import { usePrefersReducedMotion } from "@/components/semantic/use-media-query";
import { useMotionOn } from "@/components/semantic/use-root-data";

/**
 * Leans what it holds toward a mouse resting over it, as a print lifts off
 * the light table under a finger: `--lean-x` and `--lean-y` (degrees) are
 * written on the element for its CSS to turn by, only on a pointer move,
 * so a still page runs nothing. Touch, motion off and reduced motion leave
 * it flat.
 */
export function PointerLean({
  children,
  className,
  degrees = 6,
  as: Tag = "div",
}: {
  children: React.ReactNode;
  className?: string;
  /** The furthest it turns either way. */
  degrees?: number;
  as?: "div" | "section";
}) {
  const motionOn = useMotionOn();
  const reduced = usePrefersReducedMotion();
  const on = motionOn && !reduced;
  return (
    <Tag
      className={cn("fd-lean", className)}
      onPointerMove={(event: React.PointerEvent<HTMLElement>) => {
        if (!on || event.pointerType !== "mouse") return;
        const r = event.currentTarget.getBoundingClientRect();
        const u = (event.clientX - r.left) / r.width - 0.5;
        const v = (event.clientY - r.top) / r.height - 0.5;
        const el = event.currentTarget;
        el.style.setProperty("--lean-y", `${(u * 2 * degrees).toFixed(2)}deg`);
        el.style.setProperty(
          "--lean-x",
          `${(-v * 2 * degrees * 0.7).toFixed(2)}deg`
        );
        el.style.setProperty("--glint-x", `${((u + 0.5) * 100).toFixed(1)}%`);
        el.style.setProperty("--glint-y", `${((v + 0.5) * 100).toFixed(1)}%`);
      }}
      onPointerLeave={(event: React.PointerEvent<HTMLElement>) => {
        const el = event.currentTarget;
        el.style.setProperty("--lean-y", "0deg");
        el.style.setProperty("--lean-x", "0deg");
      }}
    >
      {children}
    </Tag>
  );
}
