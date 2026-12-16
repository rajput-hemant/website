import { describe, expect, test } from "vitest";

import {
  aimFor,
  decodeBoard,
  encodeBoard,
  figureGlyph,
  layoutPlate,
  PLATE_ASPECT,
  PLATE_H,
  PLATE_W,
  viewTangents,
  VOID_AIM,
} from "../plate";
import { generateSky, type SkyProject } from "../sky";

const catalogue: SkyProject[] = [
  {
    slug: "orrery",
    name: "Orrery",
    stack: ["TypeScript", "WebGL", "Rust", "Wasm"],
    status: "active",
    year: 2024,
  },
  {
    slug: "ledger",
    name: "Ledger",
    stack: ["Go", "Postgres"],
    status: "maintained",
    year: 2021,
  },
];

describe("the plate", () => {
  const sky = generateSky(catalogue);

  test("the board round-trips any slug, including empty and unicode", () => {
    for (const slug of ["orrery", "", "星図", "con:odd"]) {
      expect(decodeBoard(encodeBoard(slug))).toBe(slug);
    }
    expect(encodeBoard(null)).toBe("");
    expect(decodeBoard("")).toBeNull();
    expect(decodeBoard(undefined)).toBeNull();
  });

  test("aims at a figure, falls back to the first, and the void aims below", () => {
    const orrery = sky.constellations[0];
    expect(aimFor(sky, "orrery", "project")).toMatchObject({
      ra: orrery?.ra,
      dec: orrery?.dec,
    });
    expect(aimFor(sky, "nope", "home")).toMatchObject({ ra: orrery?.ra });
    expect(aimFor(sky, "orrery", "void")).toMatchObject(VOID_AIM);
    expect(aimFor(generateSky([]), null, "home")).toMatchObject(VOID_AIM);
  });

  test("the aimed figure's centre lands mid-plate, with its stars and lines", () => {
    const layout = layoutPlate(sky, aimFor(sky, "orrery", "project"));
    const label = layout.labels.find((l) => l.slug === "orrery");
    expect(label?.x).toBeCloseTo(PLATE_W / 2, 3);
    expect(layout.stars.filter((s) => s.con === 0)).toHaveLength(4);
    expect(layout.lines.filter((l) => l.con === 0)).toHaveLength(3);
    expect(layout.field.length).toBeGreaterThan(20);
    expect(layout.grid.startsWith("M")).toBe(true);
    for (const s of [...layout.field, ...layout.stars]) {
      expect(Number.isFinite(s.x) && Number.isFinite(s.y) && s.r > 0).toBe(
        true
      );
    }
    expect(layout.field.every((s) => s.y > -20 && s.y < PLATE_H + 20)).toBe(
      true
    );
  });

  test("is deterministic", () => {
    const aim = aimFor(sky, "ledger", "home");
    expect(JSON.stringify(layoutPlate(sky, aim))).toBe(
      JSON.stringify(layoutPlate(generateSky(catalogue), aim))
    );
  });

  test("view tangents cover the box the way SVG slice does", () => {
    const at = viewTangents(40, PLATE_ASPECT);
    const wide = viewTangents(40, 2);
    const tall = viewTangents(40, 0.5);
    expect(wide.tx).toBeCloseTo(at.tx);
    expect(wide.tx / wide.ty).toBeCloseTo(2);
    expect(tall.ty).toBeCloseTo(at.ty);
    expect(tall.tx / tall.ty).toBeCloseTo(0.5);
  });

  test("a figure glyph fits its square, even with one star", () => {
    for (const c of generateSky([
      ...catalogue,
      { slug: "", name: "", stack: [], status: "", year: null },
    ]).constellations) {
      const g = figureGlyph(c, 64);
      expect(g.stars).toHaveLength(c.stars.length);
      expect(g.lines).toHaveLength(c.edges.length);
      for (const s of g.stars) {
        expect(s.x).toBeGreaterThanOrEqual(0);
        expect(s.x).toBeLessThanOrEqual(64);
        expect(Number.isFinite(s.y)).toBe(true);
      }
    }
  });
});
