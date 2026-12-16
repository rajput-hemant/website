import { formFor, indexForm } from "@/flavors/lens/lib/optics";
import {
  blendInto,
  gridIndex,
  outline,
  vertexCount,
  writeForm,
} from "@/flavors/lens/lib/scene/form-geometry";
import { describe, expect, it } from "vitest";

const grid = { columns: 24, rows: 12 };

describe("lens form geometry", () => {
  it("indexes every quad of the wrapped grid inside the vertex range", () => {
    const index = gridIndex(grid);
    expect(index.length).toBe(24 * 12 * 6);
    expect(Math.max(...index)).toBe(vertexCount(grid) - 1);
  });

  it("draws a polygon outline that reaches 1 at its corners", () => {
    expect(outline(0, 0, 0)).toBe(1);
    const corner = outline(0, 6, 0);
    const edge = outline(Math.PI / 6, 6, 0);
    expect(corner).toBeCloseTo(1);
    expect(edge).toBeCloseTo(Math.cos(Math.PI / 6));
    expect(outline(Math.PI / 6, 6, 1)).toBeCloseTo(1);
  });

  it("writes a closed lens with unit normals pointing outward", () => {
    const n = vertexCount(grid);
    const positions = new Float32Array(n * 3);
    const normals = new Float32Array(n * 3);
    writeForm(indexForm, grid, gridIndex(grid), positions, normals);
    expect(positions[2]).toBeCloseTo(indexForm.depth);
    expect(positions[(n - 1) * 3 + 2]).toBeCloseTo(-indexForm.depth);
    for (let i = 0; i < n; i++) {
      const x = positions[i * 3] ?? 0;
      const y = positions[i * 3 + 1] ?? 0;
      const z = positions[i * 3 + 2] ?? 0;
      const nx = normals[i * 3] ?? 0;
      const ny = normals[i * 3 + 1] ?? 0;
      const nz = normals[i * 3 + 2] ?? 0;
      expect(Math.hypot(nx, ny, nz)).toBeCloseTo(1, 4);
      if (Math.hypot(x, y, z) > 0.2) {
        expect(x * nx + y * ny + z * nz).toBeGreaterThan(0);
      }
      expect(Number.isFinite(x + y + z)).toBe(true);
    }
  });

  it("bakes a blend in place", () => {
    const n = vertexCount(grid) * 3;
    const a = new Float32Array(n);
    const b = new Float32Array(n);
    const scratch = new Float32Array(n);
    const index = gridIndex(grid);
    writeForm(indexForm, grid, index, a, scratch);
    writeForm(formFor("atlas"), grid, index, b, scratch);
    const mid = Float32Array.from(a);
    blendInto(mid, b, 0.5);
    expect(mid[30]).toBeCloseTo(((a[30] ?? 0) + (b[30] ?? 0)) / 2);
    blendInto(mid, b, 1);
    mid.forEach((value, i) => expect(value).toBeCloseTo(b[i] ?? 0, 6));
  });
});
