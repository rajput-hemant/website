"use client";

import * as React from "react";

import { sceneStore } from "@/lib/scene/store";

const subscribe = (listener: () => void) => sceneStore.subscribe(listener);

/** Whether the live bench has been seen this visit. */
let seenLive = false;

/**
 * Says so when the live bench hands over to its drawing mid-visit (a slow
 * device, or a lost GPU): the lamp and the walk go, and the reader is told
 * why and that the switch still works. A bench that was never live (no
 * WebGL, motion off, 3D off) says nothing: the drawing is simply the bench.
 * A ticket tied at the paper's foot, over the stage, so it moves nothing.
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
    <p role="status" className="bn-step-down">
      {stepped
        ? "The live bench stepped down to keep this device smooth: the drawn one still takes the switch"
        : null}
    </p>
  );
}
