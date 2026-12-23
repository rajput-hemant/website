import { ShapeUtils, Vector2 } from "three";
import { describe, expect, it } from "vitest";

import {
  cutDepth,
  cutFaceFloats,
  cutReading,
  cutWidth,
  planePaths,
  wallAt,
  writeCutFace,
} from "../cut";
import { readSource, vesselParams } from "../form";
import { throwSection } from "../profile";

const section = throwSection(
  vesselParams(
    readSource(
      {
        slug: "test-pot",
        year: 2022,
        stack: ["a", "b", "c"],
        status: "active",
      },
      2026
    )
  )
);

describe("cutDepth", () => {
  it("starts outside the pot and ends on the axis, clamped", () => {
    expect(cutDepth(section, 0)).toBeGreaterThan(section.radius);
    expect(cutDepth(section, 1)).toBe(0);
    expect(cutDepth(section, -3)).toBe(cutDepth(section, 0));
    expect(cutDepth(section, 9)).toBe(0);
  });
});

describe("cutWidth", () => {
  it("is the chord's half-width, zero outside the radius", () => {
    expect(cutWidth(5, 3)).toBe(4);
    expect(cutWidth(5, 0)).toBe(5);
    expect(cutWidth(5, 6)).toBe(0);
  });
});

/** Even-odd test: is (r, y) inside the section's outline? */
function inSection(r: number, y: number) {
  const pts = section.points;
  let inside = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const a = pts[i];
    const b = pts[j];
    if (!a || !b) continue;
    if (
      a.y > y !== b.y > y &&
      r < ((b.r - a.r) * (y - a.y)) / (b.y - a.y) + a.r
    )
      inside = !inside;
  }
  return inside;
}

/** The true cut face's area, sampled on a fine grid of the plane. */
function sampledArea(depth: number) {
  const step = 0.25;
  let hits = 0;
  for (let x = -section.radius; x <= section.radius; x += step)
    for (let y = 0; y <= section.height; y += step)
      if (inSection(Math.hypot(x, depth), y)) hits++;
  return hits * step * step;
}

const triangles = new Uint32Array(
  ShapeUtils.triangulateShape(
    section.points.map((p) => new Vector2(p.r, p.y)),
    []
  ).flat()
);

describe("writeCutFace", () => {
  const out = new Float32Array(cutFaceFloats(triangles.length));
  const tris = () => {
    const list: { a: number[]; b: number[]; c: number[]; area: number }[] = [];
    for (let i = 0; i < out.length; i += 9) {
      const a = [out[i] ?? 0, out[i + 1] ?? 0];
      const b = [out[i + 3] ?? 0, out[i + 4] ?? 0];
      const c = [out[i + 6] ?? 0, out[i + 7] ?? 0];
      const area =
        ((b[0] ?? 0) - (a[0] ?? 0)) * ((c[1] ?? 0) - (a[1] ?? 0)) -
        ((c[0] ?? 0) - (a[0] ?? 0)) * ((b[1] ?? 0) - (a[1] ?? 0));
      list.push({ a, b, c, area: area / 2 });
    }
    return list;
  };

  it("at depth 0 is the section itself, mirrored", () => {
    writeCutFace(section, triangles, 0, out);
    const total = tris().reduce((sum, t) => sum + Math.abs(t.area), 0);
    const truth = sampledArea(0);
    expect(Math.abs(total - truth) / truth).toBeLessThan(0.01);
    expect(out.every((v, i) => i % 3 !== 2 || v === 0)).toBe(true);
  });

  it("outside the pot has no area at all", () => {
    writeCutFace(section, triangles, cutDepth(section, 0), out);
    expect(out.every(Number.isFinite)).toBe(true);
    expect(tris().every((t) => Math.abs(t.area) < 1e-9)).toBe(true);
  });

  for (const amount of [0.2, 0.45, 0.7, 0.9]) {
    it(`at ${amount * 100}% keeps every corner on clay and matches the true face`, () => {
      const depth = cutDepth(section, amount);
      writeCutFace(section, triangles, depth, out);
      const list = tris();
      const live = list.filter((t) => Math.abs(t.area) > 1e-6);
      expect(live.length).toBeGreaterThan(0);
      // Every corner of a triangle with area maps back onto the section
      // (within a hair, for corners on its outline).
      for (const t of live)
        for (const [x = 0, y = 0] of [t.a, t.b, t.c]) {
          const r = Math.hypot(x, depth);
          const near =
            inSection(r, y) ||
            section.points.some((p) => Math.hypot(p.r - r, p.y - y) < 0.05) ||
            [-0.02, 0.02].some(
              (e) => inSection(r + e, y) || inSection(r, y + e)
            );
          expect(near).toBe(true);
        }
      // No triangle with area reaches above the clay the plane meets.
      let top = 0;
      section.points.forEach((p, i) => {
        const q = section.points[(i + 1) % section.points.length] ?? p;
        if (p.r >= depth) top = Math.max(top, p.y);
        if (p.r >= depth !== q.r >= depth)
          top = Math.max(
            top,
            p.y + ((q.y - p.y) * (depth - p.r)) / (q.r - p.r)
          );
      });
      for (const t of live)
        for (const [, y = 0] of [t.a, t.b, t.c])
          expect(y).toBeLessThanOrEqual(top + 1e-3);
      // Signed areas add up to the true face: no slivers, no folds left over.
      const signed = Math.abs(list.reduce((sum, t) => sum + t.area, 0));
      const truth = sampledArea(depth);
      expect(Math.abs(signed - truth) / truth).toBeLessThan(0.03);
    });
  }
});

describe("cutReading", () => {
  it("rounds to a tenth of a mm and measures the depth inside", () => {
    const reading = cutReading(section, 7.234);
    expect(reading.wall).toBe(7.2);
    expect(reading.depth).toBe(Math.round(section.height - section.floor));
    expect(reading.base).toBeGreaterThan(0);
    expect(reading.lip).toBeGreaterThan(0);
  });
});

describe("wallAt", () => {
  it("reads the wall itself through the axis and thicker off it", () => {
    expect(wallAt(100, 7, 0)).toBe(7);
    expect(wallAt(100, 7, 60)).toBeGreaterThan(7);
    // Short of the hollow the plane meets only clay; past the pot, nothing.
    expect(wallAt(100, 7, 95)).toBeCloseTo(Math.sqrt(100 ** 2 - 95 ** 2), 0);
    expect(wallAt(100, 7, 120)).toBe(0);
  });
});

describe("planePaths", () => {
  it("draws the clay and the hollow on the plane, both halves", () => {
    const through = planePaths(section, 0, 0.99, 0.14);
    expect(through.face.match(/M /g)).toHaveLength(2);
    expect(through.hollow.match(/M /g)).toHaveLength(2);
  });

  it("is empty once the wire is out of the pot", () => {
    const out = planePaths(section, section.radius + 2, 0.99, 0.14);
    expect(out.face).toBe("");
    expect(out.hollow).toBe("");
  });
});
