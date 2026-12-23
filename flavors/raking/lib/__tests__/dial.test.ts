import { arcFraction, arcPoint } from "@/flavors/raking/lib/garden/dial";
import { describe, expect, it } from "vitest";

describe("the light dial's face", () => {
  it("puts the sun under a pointer on the arc", () => {
    for (const f of [0.05, 0.25, 0.5, 0.75, 0.95]) {
      const [x, y] = arcPoint(f);
      expect(arcFraction(x, y)).toBeCloseTo(f, 3);
    }
  });

  it("follows the pointer's angle off the arc", () => {
    const [x, y] = arcPoint(0.3);
    // Twice as far out along the same ray from the pivot under the face.
    const [cx, cy] = [120, 80];
    expect(arcFraction(cx + (x - cx) * 2, cy + (y - cy) * 2)).toBeCloseTo(
      0.3,
      3
    );
  });

  it("reads the hour figures under the ground as their hours", () => {
    const [x6] = arcPoint(0);
    const [x12] = arcPoint(0.5);
    const [x18] = arcPoint(1);
    expect(arcFraction(x6, 68)).toBeLessThan(0.02);
    expect(arcFraction(x12, 68)).toBeCloseTo(0.5, 3);
    expect(arcFraction(x18, 68)).toBeGreaterThan(0.98);
  });
});
