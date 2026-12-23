"use client";

import * as React from "react";
import { useFrame, useThree } from "@react-three/fiber";

import { sceneStore } from "@/lib/scene/store";

import { createFrameMonitor } from "./frame-monitor";

/**
 * Steps the instrument down on a slow device: the pixel ratio a notch at a
 * time, from 1.5 to 1, 0.75 and 0.5, and only then to the poster (tier 0),
 * which takes the drawing over at the same pen time (pen-clock.ts) and
 * still takes a push (poster-push.tsx). Timing comes from the real gap
 * between frames, after a grace period at mount, at each wake and at each
 * step, so the opening's slow swings and the first shader compile are
 * never read as slowness. `held` rests it while a push draws: the burst of
 * frames a hand sets off is not a measure of the device. The ratio found
 * is kept when the canvas moves to the next page's stage. Allocates
 * nothing per frame.
 */
export function RingdownMonitor({ held }: { held: () => boolean }) {
  const setDpr = useThree((s) => s.setDpr);
  const get = useThree((s) => s.get);
  const [monitor] = React.useState(() =>
    createFrameMonitor(
      Math.min(
        typeof window === "undefined" ? 1 : window.devicePixelRatio,
        sceneStore.getState().tier === 2 ? 1.5 : 1
      )
    )
  );
  const last = React.useRef(-1);
  const resting = React.useRef(false);

  React.useEffect(
    () =>
      sceneStore.subscribe((s, prev) => {
        if (s.wake !== prev.wake || (s.live && !prev.live)) {
          monitor.reset();
          last.current = -1;
        }
        // A new stage resets the session's ratio: keep the one found.
        if (s.live && !prev.live && monitor.level() < get().viewport.dpr) {
          setDpr(monitor.level());
        }
      }),
    [monitor, get, setDpr]
  );

  useFrame(() => {
    if (held()) {
      resting.current = true;
      last.current = -1;
      return;
    }
    if (resting.current) {
      // Back from a rest: the grace again, as after a wake.
      resting.current = false;
      monitor.reset();
    }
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
