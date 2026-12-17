"use client";

import * as React from "react";
import {
  observation,
  observerSnapshot,
  serverObserver,
  subscribeObserver,
} from "@/flavors/nephele/lib/atlas/observer";

/**
 * The observer's note under the plate: the visitor's local time and where
 * the light stands, and the glow of the sun (or the moon) in the stage's
 * sky, set as custom properties on the root. On the server and before
 * hydration it reads the plate's standard morning, in the same number of
 * characters, so nothing moves when the clock arrives.
 */
export function ObservedAt() {
  const snap = React.useSyncExternalStore(
    subscribeObserver,
    observerSnapshot,
    serverObserver
  );
  const seen = snap ? observation(snap) : null;
  React.useEffect(() => {
    if (!seen) return;
    const root = document.documentElement.style;
    root.setProperty("--nf-glow-u", `${(seen.light.glowU * 100).toFixed(1)}%`);
    root.setProperty("--nf-glow-v", `${(seen.light.glowV * 100).toFixed(1)}%`);
  }, [seen]);
  const clock = seen?.clock ?? "10:30";
  const body = seen?.night ? "moon" : "sun";
  const deg = Math.round(seen?.light.elevation ?? 44);
  const side =
    (seen?.light.side ?? -0.5) < -0.15
      ? "left"
      : (seen?.light.side ?? 0) > 0.15
        ? "right"
        : "behind";
  return (
    <span className="figures">
      Observed {clock}, local time; the {body} {deg}° up,{" "}
      {side === "behind" ? "behind the observer" : `on the ${side}`}
    </span>
  );
}
