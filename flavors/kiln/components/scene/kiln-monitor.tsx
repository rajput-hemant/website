"use client";

import * as React from "react";
import { useFrame, useThree } from "@react-three/fiber";

import { sceneStore } from "@/lib/scene/store";

import { createFrameMonitor, startRatio } from "./frame-monitor";

/** The visitor's own "Low" in Customize (the shared tier already maps it to 1). */
const lowPref = () => document.documentElement.dataset.scene === "low";

/**
 * Steps the studio down on a slow device: the pixel ratio a notch at a
 * time (1.25, 1, 0.75, 0.5), and only then to the poster (tier 0). The
 * heavy glaze (tier 2) goes once the ratio falls under 1. Timing is the
 * real gap between frames, after a grace at mount, at each wake and at
 * each step, so the throw, the one long run of frames, is measured fairly
 * and a slow machine keeps a live pot at a lower ratio instead of losing
 * it. `paused` rests it through the uneven bursts a hand makes (the wire,
 * a dip, a turn), which are not a measure of the device. Allocates nothing
 * per frame. At the visitor's "Low" it starts at a ratio of 0.75 and never
 * climbs above it, on the light glaze the shared tier 1 already gives.
 */
export function KilnMonitor({ paused }: { paused: boolean }) {
  const setDpr = useThree((s) => s.setDpr);
  const get = useThree((s) => s.get);
  const dpr = useThree((s) => s.viewport.dpr);
  const [first] = React.useState(() => ({
    low: lowPref(),
    monitor: createFrameMonitor(startRatio(dpr, lowPref())),
  }));
  const state = React.useRef(first);
  const last = React.useRef(-1);
  const rest = React.useRef(paused);

  React.useEffect(() => {
    rest.current = paused;
    // Back from a rest: the grace again, as after a wake.
    state.current.monitor.reset();
    last.current = -1;
  }, [paused]);

  // The first stage may go live before the subscription below is made.
  React.useEffect(() => {
    const ratio = state.current.monitor.dpr();
    if (ratio < get().viewport.dpr) setDpr(ratio);
  }, [get, setDpr]);

  React.useEffect(
    () =>
      sceneStore.subscribe((s, prev) => {
        const shown = s.live && !prev.live;
        // "Low" turned on or off in Customize remounts the stage: judge
        // afresh from the ratio the session starts it at.
        if (shown && lowPref() !== state.current.low) {
          const low = lowPref();
          state.current = {
            low,
            monitor: createFrameMonitor(startRatio(get().viewport.dpr, low)),
          };
        }
        const { monitor } = state.current;
        if (s.wake !== prev.wake || shown) {
          monitor.reset();
          last.current = -1;
        }
        // A new stage resets the session's ratio: keep the one found.
        if (shown && monitor.dpr() < get().viewport.dpr) {
          setDpr(monitor.dpr());
        }
      }),
    [get, setDpr]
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
    const step = state.current.monitor.sample((now - before) / 1000);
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
