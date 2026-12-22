"use client";

import * as React from "react";

import { InspectHint } from "@/components/semantic/scene/inspect-control";

/**
 * The one-time "drag to rotate" hint, set in the figure's caption line
 * instead of over the drawing. Its line is always reserved, so the caption
 * never moves when the hint appears or goes. It finds the figure's scene
 * host by its `data-scene-host` attribute.
 */
export function SlotHint() {
  const target = React.useRef<HTMLElement | null>(null);
  const find = React.useCallback((el: HTMLDivElement | null) => {
    target.current =
      el?.closest("figure")?.querySelector<HTMLElement>("[data-scene-host]") ??
      null;
  }, []);
  return (
    <div ref={find} aria-hidden className="slot-hint">
      <InspectHint target={target} className="m-0" />
    </div>
  );
}
