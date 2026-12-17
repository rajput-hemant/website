import { describe, expect, test } from "vitest";

import {
  aimFor,
  basisFor,
  decodeBoard,
  encodeBoard,
  figureGlyph,
  layoutPlate,
  placeLabels,
  PLATE_ASPECT,
  PLATE_H,
  PLATE_VIEWS,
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

  test("the basis stays orthonormal at the poles", () => {
    for (const dec of [90, -90, 89.9999999]) {
      const { f, r, u } = basisFor(6, dec);
      const dot = (a: typeof f, b: typeof f) =>
        a.x * b.x + a.y * b.y + a.z * b.z;
      expect(Math.hypot(r.x, r.y, r.z)).toBeCloseTo(1, 6);
      expect(Math.hypot(u.x, u.y, u.z)).toBeCloseTo(1, 6);
      expect(dot(f, r)).toBeCloseTo(0, 6);
      expect(dot(u, r)).toBeCloseTo(0, 6);
    }
  });

  test("names stay inside each view and never overlap", () => {
    const wide = generateSky([
      ...catalogue,
      ...["a", "b", "c", "d", "e", "f"].map((slug, i) => ({
        slug,
        name: `A rather long figure name ${slug}`,
        stack: ["x", "y", "z"],
        status: "active",
        year: 2024 + (i % 2),
      })),
    ]);
    const layout = layoutPlate(wide, aimFor(wide, "orrery", "projects"), {
      selected: 0,
    });
    for (const [key, labels] of [
      ["wide", layout.labels],
      ["square", layout.squareLabels],
    ] satisfies [keyof typeof PLATE_VIEWS, typeof layout.labels][]) {
      const { view, size } = PLATE_VIEWS[key];
      const boxes = labels.map((l) => {
        const w = [...l.name].length * size * 0.8;
        return { x0: l.x - w / 2, x1: l.x + w / 2, y0: l.y - size, y1: l.y };
      });
      for (const b of boxes) {
        expect(b.x0).toBeGreaterThanOrEqual(view.x0);
        expect(b.x1).toBeLessThanOrEqual(view.x1);
        expect(b.y0).toBeGreaterThanOrEqual(view.y0);
        expect(b.y1).toBeLessThanOrEqual(view.y1);
      }
      boxes.forEach((a, i) =>
        boxes.slice(i + 1).forEach((b) => {
          const apart =
            a.x1 <= b.x0 || b.x1 <= a.x0 || a.y1 <= b.y0 || b.y1 <= a.y0;
          expect(apart).toBe(true);
        })
      );
      // The chosen figure is always named.
      expect(labels.some((l) => l.con === 0)).toBe(true);
    }
  });

  test("a name flips above its figure at the foot of the plate, and keeps off corners", () => {
    const view = { x0: 0, y0: 0, x1: 400, y1: 300 };
    const [low] = placeLabels(
      [
        {
          con: 1,
          cx: 200,
          left: 180,
          right: 220,
          top: 260,
          bottom: 290,
          w: 80,
          h: 16,
        },
      ],
      { view, gap: 8, selected: -1 }
    );
    expect(low?.y).toBeLessThan(260);
    const [edge] = placeLabels(
      [
        {
          con: 2,
          cx: 395,
          left: 380,
          right: 398,
          top: 100,
          bottom: 120,
          w: 80,
          h: 16,
        },
      ],
      { view, gap: 8, selected: -1 }
    );
    expect((edge?.x ?? 0) + 40).toBeLessThanOrEqual(400);
    const blocked = placeLabels(
      [
        {
          con: 3,
          cx: 200,
          left: 190,
          right: 210,
          top: 140,
          bottom: 150,
          w: 400,
          h: 16,
        },
      ],
      { view, gap: 8, selected: -1, reserved: [view] }
    );
    expect(blocked).toHaveLength(0);
  });
});
