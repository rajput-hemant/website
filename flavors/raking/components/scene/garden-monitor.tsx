"use client";

import * as React from "react";
import { useFrame, useThree } from "@react-three/fiber";

import { sceneStore } from "@/lib/scene/store";

import { createFrameMonitor } from "./frame-monitor";

/**
 * Steps the garden down on a slow device: the pixel ratio a notch at a
 * time (1.25, 1, 0.75, 0.5), and only then to the drawn plate (tier 0),
 * which still takes the rake. The heavy tier goes once the ratio falls
 * under 1. Timing is the real gap between frames, after a grace at mount,
 * at each wake and at each step, so a weak GPU keeps a live garden at a
 * lower ratio instead of losing it after one stroke. `paused` rests it
 * through the stroke itself, whose map uploads are the gesture's cost, not
 * a measure of the device. Allocates nothing per frame. The edition's own
 * copy of the kiln edition's pattern.
 */
export function GardenMonitor({ paused }: { paused: boolean }) {
  const setDpr = useThree((s) => s.setDpr);
  const get = useThree((s) => s.get);
  const dpr = useThree((s) => s.viewport.dpr);
  const [monitor] = React.useState(() => createFrameMonitor(dpr));
  const last = React.useRef(-1);
  const rest = React.useRef(paused);

  React.useEffect(() => {
    rest.current = paused;
    // Back from a rest: the grace again, as after a wake.
    monitor.reset();
    last.current = -1;
  }, [paused, monitor]);

  React.useEffect(
    () =>
      sceneStore.subscribe((s, prev) => {
        if (s.wake !== prev.wake || (s.live && !prev.live)) {
          monitor.reset();
          last.current = -1;
        }
        // A new plate resets the session's ratio: keep the one found.
        if (s.live && !prev.live && monitor.dpr() < get().viewport.dpr) {
          setDpr(monitor.dpr());
        }
      }),
    [monitor, get, setDpr]
  );

  useFrame(() => {
    if (rest.current) {
      last.current = -1;
      return;
    }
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
