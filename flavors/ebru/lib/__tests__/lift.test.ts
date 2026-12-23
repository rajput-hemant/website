import {
  gridNormals,
  heldPoint,
  LIFT_MAX,
  liftAngle,
  liftForDrag,
  liftForScroll,
  liftPoint,
  meniscus,
  WET,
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
    expect(liftForScroll(0, 300, 900)).toBe(1);
    const mid = liftForScroll(400, 300, 900);
    expect(mid).toBeGreaterThan(0);
    expect(mid).toBeLessThan(1);
    expect(liftForScroll(0, 300, 0)).toBe(0);
  });

  it("stands the whole sheet up, square to the reader, with a wet edge still on the size", () => {
    // The far edge's strip still lies on the size.
    expect(at(-0.5, 1)).toEqual([-0.5, 0]);
    expect(at(-0.5 + WET * 0.9, 1)[1]).toBe(0);
    // The held edge is nearly the sheet's whole depth above the size.
    expect(at(0.5, 1)[1]).toBeGreaterThan(0.8);
    // Just past upright: the top leans back a little, away from the reader.
    expect(LIFT_MAX).toBeGreaterThan(Math.PI / 2);
    expect(LIFT_MAX).toBeLessThan((115 * Math.PI) / 180);
  });

  it("follows a drag: up lifts, down lays it back, within the ends", () => {
    expect(liftForDrag(0.5, -100, 200)).toBeCloseTo(1, 6);
    expect(liftForDrag(0.5, 50, 200)).toBeCloseTo(0.25, 6);
    expect(liftForDrag(0.2, 900, 200)).toBe(0);
    expect(liftForDrag(0.9, -900, 200)).toBe(1);
    expect(liftForDrag(0.4, 10, 0)).toBe(0);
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

describe("the sheet held by its corners", () => {
  const p = (x: number, z: number, t: number) =>
    heldPoint(x, z, 1, t, [0, 0, 0]);

  it("lies flat until it is lifted", () => {
    expect(p(0.3, 0.2, 0)).toEqual([0.3, 0, 0.2]);
  });

  it("sags between the held corners", () => {
    const corner = p(0.5, 0.5, 1);
    const middle = p(0, 0.5, 1);
    expect(middle[1]).toBeLessThan(corner[1]);
    expect(corner[1] - middle[1]).toBeLessThan(0.1);
  });

  it("bellies toward the reader, and never dips into the size", () => {
    const flat = liftPoint(0.1, 1, 1, [0, 0]);
    const belly = p(0.5, 0.1, 1);
    expect(belly[2]).toBeGreaterThan(flat[0]);
    for (let z = -0.5; z <= 0.5; z += 0.05)
      expect(p(0, z, 0.6)[1]).toBeGreaterThanOrEqual(0);
  });
});

describe("a grid's normals", () => {
  it("point up for a flat sheet whose rows run toward the reader", () => {
    const cols = 3;
    const pos: number[] = [];
    for (let r = 0; r < cols; r++)
      for (let c = 0; c < cols; c++) pos.push(c, 0, r);
    const normal = new Float32Array(pos.length);
    gridNormals(pos, normal, cols, cols);
    for (let i = 0; i < cols * cols; i++) {
      expect(normal[i * 3]).toBeCloseTo(0, 6);
      expect(normal[i * 3 + 1]).toBeCloseTo(1, 6);
      expect(normal[i * 3 + 2]).toBeCloseTo(0, 6);
    }
  });

  it("turn toward the reader for a sheet standing up", () => {
    const cols = 3;
    const pos: number[] = [];
    // Rows climb from the size: a wall facing +z (its top row first).
    for (let r = 0; r < cols; r++)
      for (let c = 0; c < cols; c++) pos.push(c, cols - 1 - r, 0);
    const normal = new Float32Array(pos.length);
    gridNormals(pos, normal, cols, cols);
    expect(Math.abs(normal[4 * 3 + 2] ?? 0)).toBeCloseTo(1, 6);
  });
});
