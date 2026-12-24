import { describe, expect, it } from "vitest";

import {
  createFrameMonitor,
  LOW_RATIO,
  MONITOR,
  startRatio,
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

describe("the studio's frame monitor", () => {
  it("keeps a pot that holds its rate", () => {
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

  it("climbs back a notch after sustained fast windows, not above its start", () => {
    const m = createFrameMonitor(1);
    expect(run(m, 10, 3.5)).toEqual([{ kind: "dpr", dpr: 0.75 }]);
    // Three fast windows are not enough; the fourth climbs.
    expect(run(m, 60, MONITOR.grace + 3.2)).toEqual([]);
    expect(run(m, 60, 1.2)).toEqual([{ kind: "dpr", dpr: 1 }]);
    expect(run(m, 60, 10)).toEqual([]);
    expect(m.dpr()).toBe(1);
  });

  it("does not see-saw: a notch that fails twice is not tried again", () => {
    const m = createFrameMonitor(1);
    run(m, 10, 3.5);
    run(m, 60, 6);
    expect(m.dpr()).toBe(1);
    expect(run(m, 10, 3.5)).toEqual([{ kind: "dpr", dpr: 0.75 }]);
    expect(run(m, 60, 12)).toEqual([]);
    expect(m.dpr()).toBe(0.75);
  });

  it("a moderate rate neither climbs nor falls", () => {
    const m = createFrameMonitor(1);
    run(m, 10, 3.5);
    expect(run(m, 35, 12)).toEqual([]);
    expect(m.dpr()).toBe(0.75);
  });

  it("sends a device under two frames a second to the poster", () => {
    const m = createFrameMonitor(1);
    expect(m.sample(0.8)).toBeNull();
    expect(m.sample(0.8)).toBeNull();
    expect(m.sample(0.8)).toBeNull();
    expect(m.sample(0.8)).toEqual({ kind: "poster" });
  });

  it("a lone long gap between ordinary frames is a stall, not a verdict", () => {
    const m = createFrameMonitor(1);
    for (let i = 0; i < 6; i++) {
      expect(m.sample(1.2)).toBeNull();
      run(m, 40, 0.2);
    }
    m.sample(1);
    m.sample(1);
    m.sample(1);
    m.reset();
    expect(m.sample(1)).toBeNull();
    expect(m.dpr()).toBe(1);
  });

  it("starts the visitor's Low at 0.75 and never climbs past it", () => {
    expect(startRatio(1.25, true)).toBe(LOW_RATIO);
    expect(startRatio(0.5, true)).toBe(0.5);
    expect(startRatio(1.25, false)).toBe(1.25);
    const m = createFrameMonitor(startRatio(1, true));
    expect(m.dpr()).toBe(0.75);
    expect(run(m, 60, 12)).toEqual([]);
    expect(m.dpr()).toBe(0.75);
    // It still steps down, and back up only to where it started.
    expect(run(m, 10, 3.5)).toEqual([{ kind: "dpr", dpr: 0.5 }]);
    expect(run(m, 60, 12)).toEqual([{ kind: "dpr", dpr: 0.75 }]);
  });
});
