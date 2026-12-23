import { describe, expect, it } from "vitest";

import {
  focusAt,
  focusPoint,
  focusScale,
  traceRays,
  type TraceLens,
} from "../trace";

const lenses: TraceLens[] = [
  { x: 6, weight: 12 },
  { x: 20, weight: 8 },
  { x: 30, weight: 4 },
];

describe("trace", () => {
  it("scales the powers so a parallel beam focuses at the end", () => {
    const k = focusScale(lenses, 40);
    expect(k).toBeGreaterThan(0);
    const rays = traceRays(lenses, 40, k, 0, []);
    for (const ray of rays) {
      expect(Math.abs(ray.points.at(-1)?.[1] ?? 1)).toBeLessThan(1e-6);
    }
    expect(focusAt(rays)).toBeCloseTo(40, 3);
  });

  it("writes one point per lens plus the entry and the end", () => {
    const rays = traceRays(lenses, 40, focusScale(lenses, 40), 0.01, []);
    expect(rays[0]?.points).toHaveLength(lenses.length + 2);
  });

  it("moves the focus off the axis when an element is decentred", () => {
    const k = focusScale(lenses, 40);
    const rays = traceRays(lenses, 40, k, 0, [0, 0.6, 0]);
    const ends = rays.map((ray) => ray.points.at(-1)?.[1] ?? 0);
    expect(Math.max(...ends.map(Math.abs))).toBeGreaterThan(0.01);
  });

  it("keeps the focus at today but lifts it off the axis when disturbed", () => {
    const k = focusScale(lenses, 40);
    const still = focusPoint(traceRays(lenses, 40, k, 0, []));
    expect(still?.[1]).toBeCloseTo(0, 6);
    const tilted = focusPoint(traceRays(lenses, 40, k, 0.01, []));
    expect(tilted?.[0]).toBeCloseTo(40, 3);
    expect(Math.abs(tilted?.[1] ?? 0)).toBeGreaterThan(0.01);
    const decentred = focusPoint(traceRays(lenses, 40, k, 0, [0, 0.6, 0]));
    expect(decentred?.[1]).toBeGreaterThan(0.01);
  });

  it("is quiet about an empty path", () => {
    expect(focusScale([], 10)).toBe(0);
    expect(focusAt([])).toBeNull();
  });
});
