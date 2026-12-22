"use client";

import * as React from "react";
import {
  castAt,
  currentHour,
  subscribeHour,
} from "@/flavors/raking/lib/garden/hour";
import { dayFraction } from "@/flavors/raking/lib/garden/light";

/**
 * Writes the light to the root as custom properties, for everything drawn
 * in CSS and SVG: `--rl-cast-x` and `--rl-cast-y` (a shadow's offset per
 * unit of height, seen from above), `--rl-cast-o` (its strength) and
 * `--rl-day` (0 at six, 1 at eighteen). Runs after idle; until then the
 * stylesheet's morning stands in, and shadows ease round when it lands.
 */
export function SunSync() {
  React.useEffect(() => {
    const root = document.documentElement;
    const write = () => {
      const hour = currentHour();
      const cast = castAt(hour, root.dataset.theme === "dark");
      root.style.setProperty("--rl-cast-x", cast.x.toFixed(3));
      root.style.setProperty("--rl-cast-y", cast.y.toFixed(3));
      root.style.setProperty("--rl-cast-o", cast.strength.toFixed(3));
      root.style.setProperty("--rl-day", dayFraction(hour).toFixed(3));
    };
    write();
    const off = subscribeHour(write);
    const timer = setInterval(write, 60_000);
    const observer = new MutationObserver(write);
    observer.observe(root, { attributeFilter: ["data-theme"] });
    return () => {
      off();
      clearInterval(timer);
      observer.disconnect();
      for (const name of [
        "--rl-cast-x",
        "--rl-cast-y",
        "--rl-cast-o",
        "--rl-day",
      ])
        root.style.removeProperty(name);
    };
  }, []);
  return null;
}
