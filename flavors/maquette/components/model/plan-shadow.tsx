"use client";

import * as React from "react";
import {
  frameShadow,
  lightAt,
  planShadow,
  type PlanRect,
} from "@/flavors/maquette/lib/sun";
import { useSunMinutes } from "@/flavors/maquette/lib/sun-store";

import { useRootData } from "@/components/semantic/use-root-data";

/**
 * A piece's shadow on its plan, cast by the same sun (or lamp) as the
 * model: it follows the shadow study's slider on every card at once. A
 * solid piece casts a block; an open basswood `frame` casts its columns
 * and slabs as lines.
 */
export function PlanShadow({
  rect,
  height,
  frame,
  className,
}: {
  rect: PlanRect;
  /** The piece's height in the plan's units. */
  height: number;
  /** The frame's bay grid and storeys, for a basswood piece. */
  frame?: { cols: number; rows: number; storeys: number };
  className?: string;
}) {
  // Trails the model by a beat: many plans redraw without blocking the sweep.
  const minutes = React.useDeferredValue(useSunMinutes());
  const night = useRootData("theme", "light") === "dark";
  const light = lightAt(minutes, night);
  if (frame) {
    return (
      <path
        className={className}
        fill="none"
        strokeLinecap="round"
        d={frameShadow(rect, height, frame, light)}
      />
    );
  }
  return (
    <polygon className={className} points={planShadow(rect, height, light)} />
  );
}
