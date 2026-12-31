"use client";

import * as React from "react";
import { met } from "@/flavors/mission/lib/flight";

/**
 * The live MET clock: mission elapsed time since T-0. The server prints the
 * build's reading; the client takes over after hydration and ticks once a
 * second (text only, no frames) while the tab is visible.
 */
export function MetClock({
  launch,
  initial,
}: {
  /** T-0 in ms since the epoch. */
  launch: number;
  initial: string;
}) {
  const [value, setValue] = React.useState(initial);
  React.useEffect(() => {
    const tick = () => setValue(met(Date.now() - launch));
    let id = 0;
    // A hidden tab reads nothing: stop, and catch up when it comes back.
    const sync = () => {
      window.clearInterval(id);
      if (document.visibilityState !== "visible") return;
      tick();
      id = window.setInterval(tick, 1000);
    };
    const first = window.setTimeout(sync, 0);
    document.addEventListener("visibilitychange", sync);
    return () => {
      window.clearTimeout(first);
      window.clearInterval(id);
      document.removeEventListener("visibilitychange", sync);
    };
  }, [launch]);
  return (
    <b role="timer" className="font-semibold text-ink tabular-nums">
      {value}
    </b>
  );
}
