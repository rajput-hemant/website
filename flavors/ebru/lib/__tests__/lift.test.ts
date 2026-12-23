import {
  LIFT_MAX,
  liftAngle,
  liftForScroll,
  liftPoint,
  meniscus,
} from "@/flavors/ebru/lib/lift";
import { describe, expect, it } from "vitest";

const at = (z: number, t: number) => liftPoint(z, 1, t, [0, 0]);

describe("the lifted sheet", () => {
  it("lies flat on the size before it is lifted", () => {
    for (const z of [-0.5, 0, 0.5]) expect(at(z, 0)).toEqual([z, 0]);
  });

  it("keeps the far part on the bath and raises the near edge", () => {
    expect(at(-0.5, 0.5)).toEqual([-0.5, 0]);
    const near = at(0.5, 0.5);
    expect(near[1]).toBeGreaterThan(0.2);
    // Turned toward the reader: the edge comes back over the sheet.
    expect(near[0]).toBeLessThan(0.5);
  });

  it("keeps the paper's length: it bends, it never stretches", () => {
    const steps = 200;
    let length = 0;
    let prev = at(-0.5, 0.7);
    for (let i = 1; i <= steps; i++) {
      const next = at(-0.5 + i / steps, 0.7);
      length += Math.hypot(next[0] - prev[0], next[1] - prev[1]);
      prev = next;
    }
    expect(length).toBeCloseTo(1, 2);
  });

  it("is continuous through the bend", () => {
    let prev = at(-0.5, 0.6);
    for (let i = 1; i <= 400; i++) {
      const next = at(-0.5 + i / 400, 0.6);
      expect(Math.hypot(next[0] - prev[0], next[1] - prev[1])).toBeLessThan(
        0.01
      );
      prev = next;
    }
    expect(LIFT_MAX).toBeGreaterThan(Math.PI / 2);
  });

  it("lifts as the figure climbs the view, and holds at both ends", () => {
    expect(liftForScroll(900, 300, 900)).toBe(0);
    expect(liftForScroll(0, 300, 900)).toBeCloseTo(0.85, 5);
    const mid = liftForScroll(400, 300, 900);
    expect(mid).toBeGreaterThan(0);
    expect(mid).toBeLessThan(0.85);
    expect(liftForScroll(0, 300, 0)).toBe(0);
  });

  it("climbs the wall at its foot and fades away from it", () => {
    expect(meniscus(0, 0.05)).toBe(1);
    expect(meniscus(0.2, 0.05)).toBeLessThan(0.05);
  });
});

describe("the lifted sheet's turn", () => {
  it("is flat on the bath and steepest past the bend", () => {
    expect(liftAngle(-0.5, 1, 0.6)).toBe(0);
    expect(liftAngle(0.5, 1, 0.6)).toBeCloseTo(0.6 * LIFT_MAX, 6);
  });
});
