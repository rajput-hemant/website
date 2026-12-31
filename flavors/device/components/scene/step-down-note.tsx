"use client";

import * as React from "react";

import { sceneStore } from "@/lib/scene/store";

const subscribe = (listener: () => void) => sceneStore.subscribe(listener);

/** Whether the live unit has been on screen this visit. */
let seenLive = false;

/**
 * Says so when the live unit steps down to the drawing mid-visit (a slow
 * device, or a lost GPU): the unit stops turning, and the reader is told
 * why and that every control still works. A unit that was never live (no
 * WebGL, 3D turned off) says nothing: the drawing is simply the unit there.
 */
export function StepDownNote() {
  const stepped = React.useSyncExternalStore(
    subscribe,
    () => {
      const { live, maxTier } = sceneStore.getState();
      if (live) seenLive = true;
      return seenLive && maxTier === 0;
    },
    () => false
  );
  return (
    <p
      role="status"
      className="pointer-events-none absolute bottom-2 left-2 z-[11] max-w-[calc(100%-1rem)] label text-soft empty:hidden max-sm:top-2 max-sm:bottom-auto print:hidden"
    >
      {stepped
        ? "3D stepped down to keep this device smooth: the drawn unit works the same"
        : null}
    </p>
  );
}
