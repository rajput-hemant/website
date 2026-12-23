"use client";

import * as React from "react";
import {
  canvasHolder,
  onCanvasHolder,
  serverCanvasHolder,
  setCanvasHolder,
  type CanvasHolder,
} from "@/flavors/broadside/lib/scene/canvas-holder";
import type { SceneRoute } from "@/flavors/broadside/lib/scene/poses";

import { LazySceneLoader } from "./lazy-scene-loader";

/**
 * The loader for a slot that shares the page with another (Home: the
 * cover's fan and the index's plate): it lends the canvas here only while
 * this slot holds it (`canvas-holder.ts`). Handing over unmounts one
 * loader and mounts the other in the same commit, so the leaving slot's
 * poster comes back before the arriving slot's scene starts.
 */
export function HeldSceneLoader({
  route,
  holder,
}: {
  route: SceneRoute;
  holder: CanvasHolder;
}) {
  const held = React.useSyncExternalStore(
    onCanvasHolder,
    canvasHolder,
    serverCanvasHolder
  );
  return held === holder ? <LazySceneLoader route={route} /> : null;
}

/**
 * Claims the canvas for the slot it sits in while that slot is on screen,
 * and gives it back to the page's other slot when it scrolls away or the
 * page goes. Rendered by the cover's slot only.
 */
export function CanvasClaim({ holder }: { holder: CanvasHolder }) {
  const ref = React.useRef<HTMLSpanElement>(null);
  React.useEffect(() => {
    const slot = ref.current?.closest("[data-scene-slot]");
    if (!slot || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver((entries) => {
      const on = entries.some((entry) => entry.isIntersecting);
      setCanvasHolder(on ? holder : "index");
    });
    io.observe(slot);
    return () => {
      io.disconnect();
      setCanvasHolder("index");
    };
  }, [holder]);
  return <span ref={ref} hidden />;
}
