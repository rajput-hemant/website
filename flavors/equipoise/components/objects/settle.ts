"use client";

import * as React from "react";
import { stepsFor } from "@/flavors/equipoise/lib/swing";

/** Motion is on: the visitor's setting and the OS agree (`data-motion`, set before paint). */
export function motionOn(): boolean {
  return document.documentElement.dataset.motion === "on";
}

/** Sound is on (`data-sound`, the visitor's setting). */
export function soundOn(): boolean {
  return document.documentElement.dataset.sound === "on";
}

export type Runner = { wake: () => void; stop: () => void };

/**
 * A frame loop that runs only while something moves. `tick(steps)` advances
 * the object by that many fixed steps, draws it and says whether it still
 * moves; the loop stops on the frame it comes to rest, so a still object
 * asks for no frames at all. `wake()` starts it again (an interaction, a
 * new rest); with motion off it does nothing.
 */
export function createRunner(tick: (steps: number) => boolean): Runner {
  let frame = 0;
  let last = 0;
  let carry = 0;
  const loop = (now: number) => {
    const elapsed = last === 0 ? 1 / 60 : (now - last) / 1000;
    last = now;
    const next = stepsFor(carry, elapsed);
    carry = next.carry;
    if (tick(next.steps)) {
      frame = requestAnimationFrame(loop);
    } else {
      frame = 0;
      last = 0;
      carry = 0;
    }
  };
  return {
    wake() {
      if (frame !== 0 || !motionOn()) return;
      frame = requestAnimationFrame(loop);
    },
    stop() {
      if (frame !== 0) cancelAnimationFrame(frame);
      frame = 0;
      last = 0;
      carry = 0;
    },
  };
}

/** `createRunner` for a component: the latest `tick` runs, and unmounting stops it. */
export function useSettle(tick: (steps: number) => boolean): () => void {
  const tickRef = React.useRef(tick);
  const runner = React.useRef<Runner | null>(null);
  React.useLayoutEffect(() => {
    tickRef.current = tick;
  });
  React.useEffect(() => {
    const made = createRunner((steps) => tickRef.current(steps));
    runner.current = made;
    return () => {
      made.stop();
      runner.current = null;
    };
  }, []);
  return React.useCallback(() => runner.current?.wake(), []);
}
