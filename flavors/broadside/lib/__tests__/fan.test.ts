import {
  FAN_AIR,
  FAN_LIFT_Z,
  fanAngle,
  fanBounds,
  fanHit,
  fanLayer,
  fanOpening,
  fanPick,
  fanPlace,
  type FanPlace,
} from "@/flavors/broadside/lib/scene/fan";
import { SHEET_H, SHEET_W } from "@/flavors/broadside/lib/scene/sheet";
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

/** Where world point (x, y) falls across and down a fan's box `aspect` wide: fanHit's own framing, inverted. */
function toUV(x: number, y: number, aspect: number, n: number) {
  const box = fanBounds(n);
  const halfW = ((box.maxX - box.minX) / 2) * FAN_AIR;
  const halfH = ((box.maxY - box.minY) / 2) * FAN_AIR;
  const scale = Math.max(halfW / aspect, halfH) * 2;
  return {
    u: 0.5 + (x - (box.minX + box.maxX) / 2) / (aspect * scale),
    v: 0.5 - (y - (box.minY + box.maxY) / 2) / scale,
  };
}

/** A point on plate `i`, in its own frame (fractions of its half size), placed in the world. */
function onPlate(i: number, n: number, fx: number, fy: number, lift = 0) {
  const p = fanPlace(i, n, 1, lift, place());
  const lx = (fx * SHEET_W) / 2;
  const ly = (fy * SHEET_H) / 2;
  const c = Math.cos(p.angle);
  const s = Math.sin(p.angle);
  return { x: p.x + lx * c - ly * s, y: p.y + lx * s + ly * c };
}

describe("fanHit", () => {
  const n = 10;
  for (const aspect of [1.5, 4 / 3, 1]) {
    it(`picks the plate whose uncovered edge is under the pointer (aspect ${aspect.toFixed(2)})`, () => {
      for (let i = 0; i < n; i++) {
        // Each plate shows its left edge, where its number and title are printed.
        const at = onPlate(i, n, i === n - 1 ? 0 : -0.85, 0.6);
        const { u, v } = toUV(at.x, at.y, aspect, n);
        expect(fanHit(u, v, aspect, n, 1)).toBe(i);
      }
    });
  }

  it("picks the top plate over its big numeral, not the ones beneath", () => {
    const at = onPlate(n - 1, n, 0.2, -0.1);
    const { u, v } = toUV(at.x, at.y, 1.5, n);
    expect(fanHit(u, v, 1.5, n, 1)).toBe(n - 1);
  });

  it("picks nothing in the box's empty corners", () => {
    expect(fanHit(0.02, 0.02, 1.5, n, 1)).toBeNull();
    expect(fanHit(0.98, 0.98, 1.5, n, 1)).toBeNull();
    expect(fanHit(0.02, 0.98, 1.5, n, 1)).toBeNull();
  });

  it("lets the pointer follow a lifted plate up, and only that plate", () => {
    // Above every plate at rest, on the part of plate 3 that slid out.
    const at = onPlate(3, n, 0, 0.98, 1);
    const { u, v } = toUV(at.x, at.y, 1.5, n);
    expect(fanHit(u, v, 1.5, n, 1)).toBeNull();
    expect(fanHit(u, v, 1.5, n, 1, 3)).toBe(3);
    expect(fanHit(u, v, 1.5, n, 1, 6)).toBeNull();
  });

  it("answers the same plate whichever is lifted, where plates lie at rest", () => {
    const at = onPlate(5, n, -0.85, 0.6);
    const { u, v } = toUV(at.x, at.y, 1.5, n);
    for (const lifted of [null, 2, 5, 8]) {
      expect(fanHit(u, v, 1.5, n, 1, lifted)).toBe(5);
    }
  });

  it("picks nothing while the fan is mostly closed", () => {
    expect(fanHit(0.5, 0.5, 1.5, n, 0.3)).toBeNull();
  });
});

describe("fanLayer", () => {
  it("paints later plates over earlier ones at rest", () => {
    for (let i = 1; i < 9; i++) {
      expect(fanLayer(i, 9, 0)).toBeGreaterThan(fanLayer(i - 1, 9, 0));
    }
  });

  it("puts a fully lifted plate over every plate at rest", () => {
    for (let j = 0; j < 9; j++) {
      expect(fanLayer(0, 9, 1)).toBeGreaterThan(fanLayer(j, 9, 0));
    }
  });

  it("climbs past the plates after it as it lifts", () => {
    expect(fanLayer(3, 9, 0.1)).toBeLessThan(fanLayer(5, 9, 0));
    expect(fanLayer(3, 9, 0.5)).toBeGreaterThan(fanLayer(5, 9, 0));
  });
});
