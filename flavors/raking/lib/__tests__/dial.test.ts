import {
  arcFraction,
  arcPoint,
  DIAL_GROUND,
  DIAL_H,
  DIAL_TICKS,
  faceFraction,
} from "@/flavors/raking/lib/garden/dial";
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

  it("gives a figure's own hour for a press on it, anywhere across it", () => {
    const first = DIAL_TICKS[0] ?? 6;
    const last = DIAL_TICKS.at(-1) ?? 18;
    for (const hour of DIAL_TICKS) {
      const f = (hour - first) / (last - first);
      const [x] = arcPoint(f);
      // On the figure, at its edges, on its tick and on the ground line.
      for (const dx of [-5, 0, 5])
        for (const y of [DIAL_H + 4, DIAL_H, DIAL_GROUND, DIAL_GROUND - 2])
          expect(first + faceFraction(x + dx, y) * (last - first)).toBe(hour);
    }
  });

  it("reads the ground between figures by its across alone", () => {
    const [x9] = arcPoint(0.25);
    const [x12] = arcPoint(0.5);
    const mid = (x9 + x12) / 2;
    expect(faceFraction(mid, DIAL_H + 4)).toBeCloseTo(0.375, 3);
    expect(faceFraction(mid, DIAL_GROUND)).toBeCloseTo(0.375, 3);
  });

  it("still follows the arc above the ground", () => {
    for (const f of [0.1, 0.4, 0.8]) {
      const [x, y] = arcPoint(f);
      expect(faceFraction(x, y)).toBeCloseTo(f, 3);
    }
  });
});
