import { furrowLight, reverses } from "@/flavors/raking/lib/garden/furrow";
import { describe, expect, it } from "vitest";

describe("furrowLight", () => {
  it("comes from the left in the morning and the right in the evening", () => {
    expect(furrowLight(8, false).x).toBeLessThan(0);
    expect(furrowLight(17, false).x).toBeGreaterThan(0);
  });

  it("comes from behind the garden, up the plate", () => {
    expect(furrowLight(12, false).y).toBeLessThan(0);
  });

  it("is a unit heading", () => {
    for (const hour of [6, 9, 12, 15, 18]) {
      const l = furrowLight(hour, false);
      expect(Math.hypot(l.x, l.y)).toBeCloseTo(1);
    }
  });

  it("models the furrows more under a low sun than at noon", () => {
    expect(furrowLight(7, false).relief).toBeGreaterThan(
      furrowLight(12, false).relief
    );
    const moon = furrowLight(22, true).relief;
    expect(moon).toBeGreaterThan(0);
    expect(moon).toBeLessThanOrEqual(1);
  });
});

describe("reverses", () => {
  it("is a turn back on itself, not a bend", () => {
    expect(reverses(1, 0, -1, 0)).toBe(true);
    expect(reverses(1, 0, -1, 0.3)).toBe(true);
    expect(reverses(1, 0, 0, 1)).toBe(false);
    expect(reverses(1, 0, 1, 0.5)).toBe(false);
  });

  it("is never a turn with no heading", () => {
    expect(reverses(0, 0, 1, 0)).toBe(false);
  });
});
