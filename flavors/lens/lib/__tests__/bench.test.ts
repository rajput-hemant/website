import { describe, expect, it } from "vitest";

import {
  BENCH_RAYS,
  benchReadout,
  focalLength,
  placeOf,
  rayPath,
  SLIDE,
  traceBench,
} from "../bench";

describe("bench", () => {
  it("runs the light straight with nothing in the beam", () => {
    const trace = traceBench([]);
    expect(trace.rays).toHaveLength(BENCH_RAYS.length);
    for (const ray of trace.rays) {
      const [start, end] = [ray[0], ray.at(-1)];
      expect(start?.[1]).toBeCloseTo(end?.[1] ?? NaN, 9);
    }
    expect(trace.focus).toBeNull();
    expect(benchReadout(trace, 0)).toMatch(/runs straight/);
  });

  it("brings a single thin lens to focus one focal length behind it", () => {
    const trace = traceBench([{ x: 0.3, f: 0.5 }]);
    expect(trace.focus?.[0]).toBeCloseTo(0.8, 6);
    expect(trace.miss).toBeCloseTo(-0.2, 6);
    expect(benchReadout(trace, 1)).toBe(
      "Focus 200 mm short of the image plane"
    );
  });

  it("says when the image is sharp on the plane", () => {
    const trace = traceBench([{ x: 0.4, f: 0.6 }]);
    expect(trace.spot).toBeLessThan(1e-6);
    expect(benchReadout(trace, 1)).toBe("In focus on the image plane");
  });

  it("moves the focus as an element slides along the bar", () => {
    const at = (shift: number) =>
      traceBench([
        { x: placeOf(0, 4, 0), f: focalLength(0.9) },
        { x: placeOf(1, 4, shift), f: focalLength(0.55) },
      ]).miss ?? 0;
    expect(at(SLIDE)).toBeGreaterThan(at(-SLIDE));
  });

  it("keeps a slide inside its slot", () => {
    expect(placeOf(0, 4, 9)).toBeCloseTo((0.5 + SLIDE) / 4);
    expect(placeOf(3, 4, -9)).toBeCloseTo((3.5 - SLIDE) / 4);
  });

  it("sees no focus once the rays have crossed and spread", () => {
    const trace = traceBench([
      { x: 0.1, f: 0.1 },
      { x: 0.9, f: 5 },
    ]);
    expect(trace.focus).toBeNull();
    expect(benchReadout(trace, 2)).toMatch(/spreads/);
  });

  it("draws a ray as a path across the box", () => {
    expect(
      rayPath([
        [0, 1],
        [1, -1],
      ])
    ).toBe("M0 54L1000 146");
  });
});
