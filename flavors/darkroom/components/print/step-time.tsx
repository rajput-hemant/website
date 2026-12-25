"use client";

import * as React from "react";
import {
  enlargerHeight,
  secondsText,
  stepSeconds,
  subscribeEnlarger,
} from "@/flavors/darkroom/lib/scene/enlarger";

/**
 * A test-strip step's exposure time, written on the strip in pencil. Raise
 * the enlarger head and every step needs longer (the square of the
 * enlargement), so the strip under the tray re-times as the head moves.
 * The server prints the head-down times.
 */
export function StepTime({ step }: { step: number }) {
  const h = React.useSyncExternalStore(
    subscribeEnlarger,
    enlargerHeight,
    () => 0
  );
  return (
    <span aria-hidden className="step-time">
      {secondsText(stepSeconds(step, h))}
    </span>
  );
}
