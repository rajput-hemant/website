import { describe, expect, it } from "vitest";

import { createFrameMonitor, MONITOR } from "../frame-monitor";

/** Feeds `seconds` of frames at `fps`, returning every step taken. */
function feed(
  m: ReturnType<typeof createFrameMonitor>,
  fps: number,
  seconds: number
) {
  const steps = [];
  for (let i = 0; i < Math.round(fps * seconds); i++) {
    const step = m.sample(1 / fps);
    if (step) steps.push(step);
  }
  return steps;
}

describe("the instrument's frame monitor", () => {
  it("leaves a fast scene alone", () => {
    const m = createFrameMonitor(1.5);
    expect(feed(m, 60, 20)).toEqual([]);
    expect(m.level()).toBe(1.5);
  });

  it("ignores the grace period after a mount, however slow", () => {
    const m = createFrameMonitor(1.5);
    expect(feed(m, 5, MONITOR.grace * 0.9)).toEqual([]);
  });

  it("steps the pixel ratio down before it gives up to the poster", () => {
    const m = createFrameMonitor(1.5);
    const steps = feed(m, 8, 40);
    expect(steps).toEqual([
      { kind: "dpr", dpr: 1 },
      { kind: "dpr", dpr: 0.75 },
      { kind: "dpr", dpr: 0.5 },
      { kind: "poster" },
    ]);
  });

  it("keeps a scene that is slow but still draws at the least ratio", () => {
    const m = createFrameMonitor(1);
    const steps = feed(m, 15, 40);
    expect(steps).toEqual([
      { kind: "dpr", dpr: 0.75 },
      { kind: "dpr", dpr: 0.5 },
    ]);
    expect(m.level()).toBe(0.5);
  });

  it("reads a long gap as the clock asleep, not a slow frame", () => {
    const m = createFrameMonitor(1);
    feed(m, 60, 2);
    for (let i = 0; i < 20; i++) expect(m.sample(3)).toBeNull();
    expect(feed(m, 60, 5)).toEqual([]);
  });

  it("needs two slow windows in a row, so one hitch passes", () => {
    const m = createFrameMonitor(1);
    feed(m, 60, 2);
    expect(feed(m, 20, MONITOR.window)).toEqual([]);
    expect(feed(m, 60, 3)).toEqual([]);
  });
});
