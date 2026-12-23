import { afterEach, describe, expect, it, vi } from "vitest";

import {
  HURRY_FROM,
  HURRY_TO,
  penDone,
  penSeconds,
  posterRuns,
  RATE_FAST,
  RATE_START,
  resetPenClock,
  sceneHolds,
  sceneTakes,
  secondsFor,
  swingsAfter,
} from "../harmonograph/pen-clock";

afterEach(() => {
  resetPenClock();
  vi.useRealTimers();
});

describe("the pen's clock", () => {
  it("starts slow, hurries smoothly and then runs at full pace", () => {
    expect(swingsAfter(0)).toBe(0);
    expect(swingsAfter(1)).toBeCloseTo(RATE_START);
    // The rate is the slope, and it is continuous through the ramp.
    const rate = (s: number) => (swingsAfter(s + 1e-4) - swingsAfter(s)) / 1e-4;
    expect(rate(HURRY_FROM - 0.01)).toBeCloseTo(RATE_START, 1);
    expect(rate(HURRY_FROM + 0.01)).toBeCloseTo(RATE_START, 1);
    expect(rate(HURRY_TO - 0.01)).toBeCloseTo(RATE_FAST, 1);
    expect(rate(HURRY_TO + 1)).toBeCloseTo(RATE_FAST, 3);
    for (let s = 0; s < 20; s += 0.25) {
      expect(swingsAfter(s + 0.25)).toBeGreaterThan(swingsAfter(s));
    }
  });

  it("knows when a figure of n swings is done", () => {
    for (const n of [3, 30, 90]) {
      expect(swingsAfter(secondsFor(n))).toBeCloseTo(n, 3);
    }
  });

  it("hands the page's drawing from the poster to the scene and back", () => {
    vi.useFakeTimers();
    posterRuns("home", 0);
    vi.advanceTimersByTime(1500);
    const taken = sceneTakes("home");
    expect(taken).toBeCloseTo(1.5, 1);
    // A board the clock does not belong to starts from nothing.
    expect(sceneTakes("projects")).toBeNull();
    sceneHolds(4.2);
    vi.advanceTimersByTime(1000);
    // While the scene holds it, the clock is the scene's.
    expect(penSeconds("home")).toBe(4.2);
    // The scene steps down: the poster carries on from there.
    posterRuns("home", 4.2);
    vi.advanceTimersByTime(500);
    expect(penSeconds("home")).toBeCloseTo(4.7, 1);
  });

  it("is over once the page's drawing is replaced", () => {
    posterRuns("home", 0);
    // Another page's word does not end this one's drawing.
    penDone("projects");
    expect(penSeconds("home")).not.toBeNull();
    penDone("home");
    expect(penSeconds("home")).toBeNull();
    expect(sceneTakes("home")).toBeNull();
    // A new page starts a new drawing.
    posterRuns("projects", 0);
    expect(penSeconds("projects")).not.toBeNull();
  });
});
