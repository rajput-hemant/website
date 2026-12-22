import { easeFactor, springStep } from "@/flavors/timetable/lib/scene/spring";
import { describe, expect, it } from "vitest";

const run = (hz: number, seconds: number) => {
  const s = { x: 0, v: 0 };
  const frames = Math.round(seconds * hz);
  for (let i = 0; i < frames; i++) springStep(s, 1, 0.05, 0.88, 1 / hz);
  return s.x;
};

describe("springStep", () => {
  it("reproduces the 60Hz tuning one frame at a time", () => {
    const a = { x: 0, v: 0 };
    springStep(a, 1, 0.05, 0.88, 1 / 60);
    // v = (0 + 1 * 0.05) * 0.88, x += v
    expect(a.v).toBeCloseTo(0.044, 6);
    expect(a.x).toBeCloseTo(0.044, 6);
  });

  it.each([30, 120, 144])(
    "settles at %iHz on the same curve as at 60Hz",
    (hz) => {
      for (const t of [0.1, 0.25, 0.5, 1]) {
        expect(Math.abs(run(hz, t) - run(60, t))).toBeLessThan(0.1);
      }
    }
  );

  it("never integrates more than a tenth of a second at once", () => {
    const s = { x: 0, v: 0 };
    springStep(s, 1, 0.05, 0.88, 5);
    expect(s.x).toBeLessThan(1.2);
    expect(Number.isFinite(s.x)).toBe(true);
  });
});

describe("easeFactor", () => {
  it("is k for one 60Hz frame and compounds for longer ones", () => {
    expect(easeFactor(0.32, 1 / 60)).toBeCloseTo(0.32, 6);
    expect(easeFactor(0.32, 1 / 30)).toBeCloseTo(1 - 0.68 * 0.68, 6);
    expect(easeFactor(0.32, 1 / 120)).toBeLessThan(0.32);
  });
});
