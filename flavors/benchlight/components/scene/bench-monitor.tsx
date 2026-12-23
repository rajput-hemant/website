"use client";

import * as React from "react";
import { useFrame, useThree } from "@react-three/fiber";

import { sceneStore } from "@/lib/scene/store";

import { createFrameMonitor } from "./frame-monitor";

/**
 * Steps the bench down on a slow device: the pixel ratio a notch at a time
 * (1.75, 1.25, 1, 0.75, 0.5), and only then to the drawn bench (tier 0).
 * The tier stays where it is until the ratio falls under 1, so the glass
 * is rebuilt with fewer sides once at most. Timing is the real gap between
 * frames, after a grace at mount and at each wake, so a strike after a
 * sleep is never read from the first, slowest frames. Allocates nothing
 * per frame.
 */
export function BenchMonitor() {
  const setDpr = useThree((s) => s.setDpr);
  const get = useThree((s) => s.get);
  const dpr = useThree((s) => s.viewport.dpr);
  const [monitor] = React.useState(() => createFrameMonitor(dpr));
  const last = React.useRef(-1);

  React.useEffect(
    () =>
      sceneStore.subscribe((s, prev) => {
        if (s.wake !== prev.wake || (s.live && !prev.live)) {
          monitor.reset();
          last.current = -1;
        }
        // A new stage resets the session's ratio: keep the one found.
        if (s.live && !prev.live && monitor.dpr() < get().viewport.dpr) {
          setDpr(monitor.dpr());
        }
      }),
    [monitor, get, setDpr]
  );

  useFrame(() => {
    const now = performance.now();
    const before = last.current;
    last.current = now;
    if (before < 0) return;
    const step = monitor.sample((now - before) / 1000);
    if (!step) return;
    if (step.kind === "dpr") {
      setDpr(step.dpr);
      if (step.dpr < 1 && sceneStore.getState().tier === 2) {
        sceneStore.setState({ tier: 1, maxTier: 1 });
      }
    } else {
      sceneStore.setState({ tier: 0, maxTier: 0 });
    }
  });
  return null;
}
