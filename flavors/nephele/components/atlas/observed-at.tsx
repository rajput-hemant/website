"use client";

import * as React from "react";
import { acrossLight } from "@/flavors/nephele/lib/atlas/light";
import {
  observation,
  observerSnapshot,
  serverObserver,
  subscribeObserver,
  type Observation,
} from "@/flavors/nephele/lib/atlas/observer";
import { sunUp } from "@/flavors/nephele/lib/hour";

/** The observer's line for one observation (null: the plate's standard morning). */
function lineOf(seen: Observation | null): string {
  const clock = seen?.clock ?? "10:30";
  const [hh = "10", mm = "30"] = clock.split(":");
  const deg = Math.round(seen?.light.elevation ?? 44);
  const side =
    (seen?.light.side ?? -0.5) < -0.15
      ? "left"
      : (seen?.light.side ?? 0) > 0.15
        ? "right"
        : "behind";
  const where = side === "behind" ? "behind the observer" : `on the ${side}`;
  // A height only for a sun the clock can have; the moon keeps no clock.
  if (!seen?.night && sunUp(Number(hh) + Number(mm) / 60))
    return `Observed ${clock}, local time; the sun ${deg}° up, ${where}`;
  const lit = seen?.night ? "under the night sky" : "by the day lamp";
  return `Observed ${clock}, local time; ${lit}, light ${where}`;
}

/**
 * The observer's note under the plate: the visitor's local time and where
 * the light stands, and the glow of the sun (or the moon) in the stage's
 * sky, set as custom properties on the root. On the server and before
 * hydration it reads the plate's standard morning, in the same shape, so
 * nothing moves when the clock arrives. The sun's height is stated only
 * when the clock can have it (`sunUp`), the moon's never. Paper always
 * carries the day plate (print resolves to the day's colours), so the
 * printed line is the day's at the same hour: never the moon under a
 * sunlit sky. Under a storm's own plate (`storm`) the light, its glow and
 * the line are the storm's, lit from across (`acrossLight`).
 */
export function ObservedAt({ storm = false }: { storm?: boolean }) {
  const snap = React.useSyncExternalStore(
    subscribeObserver,
    observerSnapshot,
    serverObserver
  );
  // Under a storm's own plate the light is the storm's: from across.
  const read = (value: string) => {
    const o = observation(value);
    return storm ? { ...o, light: acrossLight(o.light) } : o;
  };
  const seen = snap ? read(snap) : null;
  const day = snap ? read(snap.replace("|night", "|day")) : null;
  React.useEffect(() => {
    if (!seen) return;
    const root = document.documentElement.style;
    root.setProperty("--nf-glow-u", `${(seen.light.glowU * 100).toFixed(1)}%`);
    root.setProperty("--nf-glow-v", `${(seen.light.glowV * 100).toFixed(1)}%`);
  }, [seen]);
  return (
    <span className="figures">
      <span className="print:hidden">{lineOf(seen)}</span>
      <span className="hidden print:inline">{lineOf(day)}</span>
    </span>
  );
}
