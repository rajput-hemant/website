"use client";

import * as React from "react";
import { lightAt, PHASE_NAME } from "@/flavors/raking/lib/garden/light";

import { useRootData } from "@/components/semantic/use-root-data";

const subscribeToMinutes = (onChange: () => void) => {
  const timer = setInterval(onChange, 60_000);
  return () => clearInterval(timer);
};

const hourNow = () => {
  const now = new Date();
  return now.getHours();
};

/**
 * The light the live garden is lit by, from the visitor's own clock. It
 * holds one line from the first paint and only shows once the scene is
 * live (styles.css), so it never moves the page.
 */
export function LightCaption() {
  const dark = useRootData("theme", "light") === "dark";
  const hour = React.useSyncExternalStore(
    subscribeToMinutes,
    hourNow,
    () => -1
  );
  const phase = hour < 0 ? null : lightAt(hour, dark).phase;
  return (
    <span className="rl-light-caption block h-[1.6em] truncate text-faint">
      {phase ? `Lit as it is lit where you are: ${PHASE_NAME[phase]}.` : ""}
    </span>
  );
}
