import { describe, expect, it } from "vitest";

import {
  createFrameMonitor,
  MONITOR,
  type MonitorStep,
} from "../frame-monitor";

/** Feeds `seconds` of frames at `fps`; returns the steps taken. */
function run(
  m: ReturnType<typeof createFrameMonitor>,
  fps: number,
  seconds: number
) {
  const steps: MonitorStep[] = [];
  const n = Math.round(fps * seconds);
  for (let i = 0; i < n; i++) {
    const step = m.sample(1 / fps);
    if (step) steps.push(step);
  }
  return steps;
}

describe("the garden's frame monitor", () => {
  it("keeps a garden that holds its rate", () => {
    const m = createFrameMonitor(1);
    expect(run(m, 40, 10)).toEqual([]);
    expect(m.dpr()).toBe(1);
  });

  it("steps the pixel ratio down a notch at a time before the poster", () => {
    const m = createFrameMonitor(1);
    expect(run(m, 10, 3.5)).toEqual([{ kind: "dpr", dpr: 0.75 }]);
    expect(run(m, 10, 3.5)).toEqual([{ kind: "dpr", dpr: 0.5 }]);
    // At the least ratio, only a rate under the floor gives up.
    expect(run(m, 11, 5)).toEqual([]);
    expect(run(m, 8, 4)).toEqual([{ kind: "poster" }]);
    expect(run(m, 8, 4)).toEqual([]);
  });

  it("starts at the ratio the canvas has", () => {
    expect(createFrameMonitor(1.25).dpr()).toBe(1.25);
    expect(createFrameMonitor(1.5).dpr()).toBe(1.25);
    expect(createFrameMonitor(0.9).dpr()).toBe(0.75);
    expect(createFrameMonitor(0.5).dpr()).toBe(
      MONITOR.ratios[MONITOR.ratios.length - 1]
    );
  });

  it("reads neither the grace after a wake nor the clock asleep", () => {
    const m = createFrameMonitor(1);
    // The slow first frames after a wake are inside the grace.
    expect(run(m, 4, MONITOR.grace)).toEqual([]);
    // A long gap is the clock asleep: it starts the window afresh.
    expect(m.sample(2)).toBeNull();
    expect(run(m, 40, 3)).toEqual([]);
    m.reset();
    expect(run(m, 4, MONITOR.grace)).toEqual([]);
    expect(m.dpr()).toBe(1);
  });

  it("needs two slow windows in a row, not one", () => {
    const m = createFrameMonitor(1);
    run(m, 40, 1);
    expect(run(m, 10, 1.05)).toEqual([]);
    expect(run(m, 40, 1.05)).toEqual([]);
    expect(run(m, 10, 1.05)).toEqual([]);
    expect(m.dpr()).toBe(1);
  });
});
