"use client";

import { lightAt, PHASE_NAME } from "@/flavors/raking/lib/garden/light";

import { useRootData } from "@/components/semantic/use-root-data";

import { useHour } from "./use-hour";

/**
 * The light the live garden is lit by: the visitor's own clock, or the
 * hour the dial holds. It holds one line from the first paint and only
 * shows once the scene is live (styles.css), so it never moves the page.
 */
export function LightCaption() {
  const dark = useRootData("theme", "light") === "dark";
  const { hour, held } = useHour();
  const phase = hour < 0 ? null : lightAt(hour, dark).phase;
  return (
    <span className="rl-light-caption block h-[1.6em] truncate text-faint">
      {phase
        ? held
          ? `Lit for the hour on the dial: ${PHASE_NAME[phase]}.`
          : `Lit as it is lit where you are: ${PHASE_NAME[phase]}.`
        : ""}
    </span>
  );
}
