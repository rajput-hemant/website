import type { Side } from "@/flavors/enfilade/lib/gallery";
import {
  angleAt,
  arcPath,
  fractionAt,
  MAP,
  mapPoint,
  nearestStop,
} from "@/flavors/enfilade/lib/room";
import {
  guideAngles,
  HALL,
  ORBIT,
  orbitInto,
  plinthAt,
} from "@/flavors/enfilade/lib/scene/hall";
import { describe, expect, it } from "vitest";

const eye = () => ({
  position: [0, 0, 0] satisfies [number, number, number],
  target: [0, 0, 0] satisfies [number, number, number],
  fov: 40,
});

describe("enfilade room", () => {
  it("spreads the guide stops from the door side to the far side", () => {
    expect(guideAngles(0)).toEqual([]);
    expect(guideAngles(1)).toHaveLength(1);
    const four = guideAngles(4);
    expect(four).toHaveLength(4);
    for (let i = 1; i < four.length; i++) {
      expect(four[i] ?? 0).toBeLessThan(four[i - 1] ?? 0);
    }
    for (const a of four) {
      expect(a).toBeGreaterThanOrEqual(ORBIT.min);
      expect(a).toBeLessThanOrEqual(ORBIT.max);
    }
  });

  it("keeps the orbiting eye inside the bay and off the walls", () => {
    const sides: Side[] = [-1, 1];
    for (const side of sides) {
      const { x, z } = plinthAt(3, side);
      for (let a = -1.5; a <= 1.5; a += 0.1) {
        const out = orbitInto(3, side, a, 0, eye());
        const [px, , pz] = out.position;
        expect(Math.abs(px)).toBeLessThan(HALL.width / 2 - 0.3);
        // Never through the partition behind the work.
        expect(pz).toBeGreaterThan(z + HALL.setBack - HALL.bay / 2 + 0.1);
        expect(Math.hypot(px - x, pz - z)).toBeCloseTo(ORBIT.radius, 5);
      }
    }
  });

  it("aims at the work, and leans it right of centre when asked", () => {
    const { x, z } = plinthAt(2, 1);
    const square = orbitInto(2, 1, 0, 0, eye());
    expect(square.target[0]).toBeCloseTo(x);
    expect(square.target[2]).toBeCloseTo(z);
    const leaned = orbitInto(2, 1, 0, 1, eye());
    // Square on to a right-wall work the eye looks along +x; its right is +z,
    // so the aim moves to -z and the work slides right in the frame.
    expect(leaned.target[2]).toBeCloseTo(z - 1);
  });

  it("draws the plan with the door on the side the work faces from", () => {
    const left = mapPoint(ORBIT.max, -1);
    const right = mapPoint(ORBIT.max, 1);
    expect(left.x).toBeLessThan(MAP.cx);
    expect(right.x).toBeGreaterThan(MAP.cx);
    expect(mapPoint(0, 1)).toEqual({ x: MAP.cx, y: MAP.cy + MAP.r });
    expect(arcPath(1).startsWith("M")).toBe(true);
  });

  it("finds the nearest stop and maps the control both ways", () => {
    const stops = guideAngles(3);
    expect(nearestStop(stops, stops[1] ?? 0)).toBe(1);
    expect(nearestStop(stops, 99)).toBe(0);
    expect(angleAt(0)).toBeCloseTo(ORBIT.max);
    expect(angleAt(100)).toBeCloseTo(ORBIT.min);
    expect(fractionAt(angleAt(37))).toBe(37);
  });
});
