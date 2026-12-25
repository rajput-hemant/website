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
import { sunUp, UNREAD_CLOCK } from "@/flavors/nephele/lib/hour";

/**
 * Before the visitor's clock is known (the server's render, and a page
 * without script) the observer has read nothing yet, so the note names no
 * hour and no light rather than a standard one.
 */
const UNREAD = `Observed ${UNREAD_CLOCK}, local time; the light not yet read`;

/**
 * Every shape the line can take, set unseen in the same cell so its box
 * is the tallest before the clock arrives and nothing moves when it does.
 */
const SHAPES = [
  UNREAD,
  "Observed 00:00, local time; the sun 58° up, behind the observer",
  "Observed 00:00, local time; under the night sky, light behind the observer",
  "Observed 00:00, local time; by the day lamp, light behind the observer",
];

/** The observer's line for one observation (null: not yet read). */
function lineOf(seen: Observation | null): string {
  if (!seen) return UNREAD;
  const { clock } = seen;
  const [hh = "10", mm = "30"] = clock.split(":");
  const deg = Math.round(seen.light.elevation);
  const side =
    seen.light.side < -0.15
      ? "left"
      : seen.light.side > 0.15
        ? "right"
        : "behind";
  const where = side === "behind" ? "behind the observer" : `on the ${side}`;
  // A height only for a sun the clock can have; the moon keeps no clock.
  if (!seen.night && sunUp(Number(hh) + Number(mm) / 60))
    return `Observed ${clock}, local time; the sun ${deg}° up, ${where}`;
  const lit = seen.night ? "under the night sky" : "by the day lamp";
  return `Observed ${clock}, local time; ${lit}, light ${where}`;
}

/**
 * The observer's note under the plate: the visitor's local time and where
 * the light stands, and the glow of the sun (or the moon) in the stage's
 * sky, set as custom properties on the root. On the server and before
 * hydration it says the light is not yet read, and every shape it can
 * take holds the same cell, so nothing moves when the clock arrives. The sun's height is stated only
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
    <span className="nf-hour-note figures">
      <span className="print:hidden">{lineOf(seen)}</span>
      <span className="hidden print:inline">{lineOf(day)}</span>
      {SHAPES.map((line) => (
        <span key={line} aria-hidden className="nf-hour-reserve print:hidden">
          {line}
        </span>
      ))}
    </span>
  );
}
