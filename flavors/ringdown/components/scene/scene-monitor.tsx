"use client";

import * as React from "react";
import { useFrame, useThree } from "@react-three/fiber";

import { sceneStore } from "@/lib/scene/store";

import { createFrameMonitor } from "./frame-monitor";

/**
 * Steps the instrument down on a slow device: the pixel ratio first, from
 * 1.5 to 1 to 0.75, and only then to the poster (tier 0), which takes the
 * drawing over at the same pen time (pen-clock.ts). Timing comes from the
 * real gap between frames, after a grace period at mount and at each
 * wake, so the opening's slow swings and the first shader compile are
 * never read as slowness. Allocates nothing per frame.
 */
export function RingdownMonitor() {
  const setDpr = useThree((s) => s.setDpr);
  const [monitor] = React.useState(() =>
    createFrameMonitor(
      Math.min(
        typeof window === "undefined" ? 1 : window.devicePixelRatio,
        sceneStore.getState().tier === 2 ? 1.5 : 1
      )
    )
  );
  const last = React.useRef(-1);

  React.useEffect(
    () =>
      sceneStore.subscribe((s, prev) => {
        if (s.wake !== prev.wake || (s.live && !prev.live)) {
          monitor.reset();
          last.current = -1;
        }
      }),
    [monitor]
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
      if (step.dpr <= 1) sceneStore.setState({ tier: 1, maxTier: 1 });
    } else {
      sceneStore.setState({ tier: 0, maxTier: 0 });
    }
  });
  return null;
}
