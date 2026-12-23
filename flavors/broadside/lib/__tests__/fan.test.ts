import {
  FAN_LIFT_Z,
  fanAngle,
  fanBounds,
  fanOpening,
  fanPick,
  fanPlace,
  type FanPlace,
} from "@/flavors/broadside/lib/scene/fan";
import { SHEET_H } from "@/flavors/broadside/lib/scene/sheet";
import { describe, expect, it } from "vitest";

const place = (): FanPlace => ({ x: 0, y: 0, z: 0, angle: 0 });

describe("fanOpening", () => {
  it("is closed until the slot is well in view, and open by its middle", () => {
    expect(fanOpening(0)).toBe(0);
    expect(fanOpening(0.12)).toBe(0);
    expect(fanOpening(0.3)).toBeCloseTo(0.5);
    expect(fanOpening(0.48)).toBe(1);
    expect(fanOpening(1)).toBe(1);
  });
});

describe("fanPlace", () => {
  it("squares the stack when closed: every plate upright over the pivot", () => {
    for (let i = 0; i < 5; i++) {
      const p = fanPlace(i, 5, 0, 0, place());
      expect(p.angle).toBeCloseTo(0);
      expect(p.x).toBeCloseTo(0);
    }
  });

  it("fans left to right, each later plate over the one before", () => {
    const a = fanPlace(0, 9, 1, 0, place());
    const b = fanPlace(4, 9, 1, 0, place());
    const c = fanPlace(8, 9, 1, 0, place());
    expect(a.x).toBeLessThan(b.x);
    expect(b.x).toBeCloseTo(0);
    expect(c.x).toBeGreaterThan(b.x);
    expect(a.angle).toBeCloseTo(-c.angle);
    expect(a.z).toBeLessThan(c.z);
  });

  it("lifts a picked plate out along its own height and over the stack", () => {
    const rest = fanPlace(2, 9, 1, 0, place());
    const up = fanPlace(2, 9, 1, 1, place());
    expect(Math.hypot(up.x, up.y)).toBeGreaterThan(Math.hypot(rest.x, rest.y));
    expect(up.z).toBeGreaterThan(fanPlace(8, 9, 1, 0, place()).z);
    expect(up.z - rest.z).toBeCloseTo(FAN_LIFT_Z);
  });
});

describe("fanBounds", () => {
  it("holds every plate, fanned and lifted, and is symmetric", () => {
    const box = fanBounds(9);
    expect(box.minX).toBeCloseTo(-box.maxX);
    expect(box.maxY).toBeGreaterThan(SHEET_H);
    expect(box.maxX - box.minX).toBeGreaterThan(2);
  });

  it("is one upright plate for a single plate", () => {
    const box = fanBounds(1);
    expect(box.maxX - box.minX).toBeCloseTo(1);
  });
});

describe("fanAngle and fanPick", () => {
  it("runs from the left plate to the right", () => {
    expect(fanAngle(0, 3)).toBeGreaterThan(0);
    expect(fanAngle(1, 3)).toBeCloseTo(0);
    expect(fanAngle(0, 1)).toBe(0);
  });

  it("picks by the pointer's place across, only once the fan is open", () => {
    expect(fanPick(-1, 10, 1)).toBe(0);
    expect(fanPick(1, 10, 1)).toBe(9);
    expect(fanPick(0, 9, 1)).toBe(4);
    expect(fanPick(0, 9, 0.2)).toBeNull();
    expect(fanPick(0, 0, 1)).toBeNull();
  });
});
