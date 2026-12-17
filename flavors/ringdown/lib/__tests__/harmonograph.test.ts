import {
  decodeBoard,
  encodeBoard,
  figureItem,
  itemFigure,
} from "@/flavors/ringdown/lib/harmonograph/board";
import {
  engrave,
  placeLabels,
} from "@/flavors/ringdown/lib/harmonograph/engraving";
import {
  figureFor,
  figuresFor,
  latestYear,
  MAX_POINTS,
  nudged,
  phaseText,
  plateOf,
  pointCount,
  positionAt,
  ratioOf,
  restOf,
  roman,
  swingsOf,
  trace,
  yearsOf,
  type FigureSource,
} from "@/flavors/ringdown/lib/harmonograph/figure";
import {
  frameFor,
  FRAMES,
  hull,
  PARTS,
  project,
  type Vec3,
} from "@/flavors/ringdown/lib/harmonograph/instrument";
import {
  figurePath,
  simplifyIndices,
} from "@/flavors/ringdown/lib/harmonograph/path";
import { PerspectiveCamera, Vector3 } from "three";
import { describe, expect, it } from "vitest";

import { projects } from "@/content/fallback/projects";

import { collection } from "../collection";

const source = (over: Partial<FigureSource> = {}): FigureSource => ({
  slug: "alpha",
  name: "Alpha",
  status: "maintained",
  year: 2023,
  stack: 3,
  featured: false,
  ...over,
});

describe("a project's figure", () => {
  it("is the same every time for the same project", () => {
    const a = figureFor(source(), 0, 2025);
    const b = figureFor(source(), 0, 2025);
    expect(a).toEqual(b);
    expect(Array.from(trace(a))).toEqual(Array.from(trace(b)));
    // Its place in the catalogue does not change it, its slug does.
    expect(figureFor(source(), 5, 2025).x).toEqual(a.x);
    expect(figureFor(source({ slug: "beta" }), 0, 2025).x).not.toEqual(a.x);
  });

  it("reads the ratio from the stack, in unison for one tool", () => {
    expect(ratioOf(0)).toEqual([1, 1]);
    expect(ratioOf(1)).toEqual([1, 1]);
    expect(ratioOf(2)).toEqual([2, 1]);
    expect(ratioOf(3)).toEqual([3, 2]);
    expect(ratioOf(40)).toEqual([7, 4]);
    expect(ratioOf(Number.NaN)).toEqual([1, 1]);
    const f = figureFor(source({ stack: 3 }), 0, 2025);
    // Mistuned a little, so the figure turns as it shrinks.
    expect(f.y.freq / f.x.freq).not.toBe(2 / 3);
    expect(Math.abs(f.y.freq / f.x.freq - 2 / 3)).toBeLessThan(0.02);
  });

  it("damps by status: archived work winds furthest down", () => {
    const left = (status: string) => {
      const f = figureFor(source({ status }), 0, 2025);
      return Math.exp(-((f.x.damp + f.y.damp) / 2) * f.swings);
    };
    expect(restOf("archived")).toBeLessThan(restOf("maintained"));
    expect(restOf("maintained")).toBeLessThan(restOf("wip"));
    expect(restOf("wip")).toBeLessThan(restOf("active"));
    expect(restOf("unheard-of")).toBe(restOf("maintained"));
    expect(left("archived")).toBeLessThan(left("active"));
    expect(Math.abs(left("archived") - restOf("archived"))).toBeLessThan(0.05);
  });

  it("runs longer the more years the project has run", () => {
    expect(yearsOf(2025, 2025)).toBe(1);
    expect(yearsOf(2022, 2025)).toBe(4);
    expect(yearsOf(1990, 2025)).toBe(6);
    expect(yearsOf(null, 2025)).toBe(2);
    expect(yearsOf(3000, 2025)).toBe(2);
    expect(swingsOf(4)).toBeGreaterThan(swingsOf(1));
    expect(latestYear([source({ year: 2019 }), source({ year: 2024 })])).toBe(
      2024
    );
    expect(latestYear([])).toBeNull();
  });

  it("hangs a third pendulum, under the table, for featured work only", () => {
    expect(figureFor(source({ featured: true }), 0, 2025).table).not.toBeNull();
    expect(figureFor(source(), 0, 2025).table).toBeNull();
  });

  it("stays inside the unit disc and within the point budget", () => {
    const out = [0, 0, 0, 0, 0, 0];
    for (const f of figuresFor([
      source(),
      source({ slug: "b", stack: 9, featured: true, status: "active" }),
      source({ slug: "", stack: 0, year: null, status: "x" }),
      source({ slug: "日本語", stack: 5, year: 1890 }),
    ])) {
      expect(pointCount(f)).toBeLessThanOrEqual(MAX_POINTS);
      for (let t = 0; t <= f.swings; t += 0.37) {
        positionAt(f, t, out);
        expect(Math.hypot(out[4] ?? 0, out[5] ?? 0)).toBeLessThanOrEqual(1.5);
        expect(Math.abs(out[4] ?? 0)).toBeLessThanOrEqual(1.0001);
        expect(Math.abs(out[5] ?? 0)).toBeLessThanOrEqual(1.0001);
      }
    }
  });

  it("keeps the pen where it is when pushed, and moves on from there", () => {
    const f = figureFor(source({ featured: true }), 0, 2025);
    const t = 7.3;
    const before = [0, 0, 0, 0, 0, 0];
    const after = [0, 0, 0, 0, 0, 0];
    positionAt(f, t, before);
    const g = nudged(f, t, [0.3, -0.2]);
    positionAt(g, 0, after);
    for (let i = 0; i < 6; i++) {
      expect(after[i]).toBeCloseTo(before[i] ?? 0, 4);
    }
    expect(g.reach).toBe(f.reach);
    expect(g.x.amp).not.toBe(f.x.amp);
    // A push after the pen lifted starts from what is left of the swing.
    const late = nudged(f, t, [0, 0], 0);
    positionAt(late, 0, after);
    expect(Math.abs(after[0] ?? 1)).toBeLessThan(1e-9);
  });

  it("is written as a compact path that keeps its shape", () => {
    const f = figureFor(source({ stack: 4 }), 0, 2025);
    const xy = trace(f);
    const d = figurePath(xy);
    expect(d.startsWith("M")).toBe(true);
    expect(d).not.toMatch(/NaN|e-/);
    expect(d.length).toBeLessThan(16000);
    expect(figurePath(new Float32Array())).toBe("");
    const kept = simplifyIndices(xy, 0.003);
    expect(kept[0]).toBe(0);
    expect(kept[kept.length - 1]).toBe(xy.length / 2 - 1);
    expect(kept.length).toBeLessThan(xy.length / 2);
  });

  it("names its numbers as the catalogue does", () => {
    expect(roman(1)).toBe("I");
    expect(roman(4)).toBe("IV");
    expect(roman(9)).toBe("IX");
    expect(roman(14)).toBe("XIV");
    expect(plateOf(0)).toBe("I");
    expect(phaseText(figureFor(source(), 0, 2025))).toMatch(/^\d\.\d\dπ$/);
  });
});

describe("the board", () => {
  it("round-trips the figures and the page's own", () => {
    const sources = [
      source(),
      source({ slug: "b", year: null, featured: true }),
    ];
    const board = decodeBoard(encodeBoard(sources, 1));
    expect(board.focus).toBe(1);
    expect(board.sources.map((s) => s.slug)).toEqual(["alpha", "b"]);
    expect(board.sources[1]?.featured).toBe(true);
  });

  it("reads anything malformed as an empty table", () => {
    expect(decodeBoard(null)).toEqual({ sources: [], focus: -1 });
    expect(decodeBoard("{")).toEqual({ sources: [], focus: -1 });
    expect(decodeBoard('{"s":[["a"]],"f":4}')).toEqual({
      sources: [],
      focus: -1,
    });
  });

  it("names items and reads them back", () => {
    expect(itemFigure(figureItem(3))).toBe(3);
    expect(itemFigure("event:3")).toBe(-1);
    expect(itemFigure(null)).toBe(-1);
  });
});

describe("the instrument's camera", () => {
  it("projects as three's camera does", () => {
    for (const frame of [FRAMES.wide, FRAMES.tall]) {
      const camera = new PerspectiveCamera(
        frame.fov,
        frame.width / frame.height,
        0.1,
        40
      );
      camera.position.set(...frame.eye);
      camera.lookAt(...frame.target);
      camera.updateMatrixWorld();
      for (const p of [
        [0, 0, 0],
        [0.4, 0.1, 0.6],
        [-0.84, 0.47, -0.4],
        [0, -1.6, 0.26],
      ] satisfies Vec3[]) {
        const v = new Vector3(...p).project(camera);
        const [x = 0, y = 0] = project(frame, p);
        expect(x).toBeCloseTo(((v.x + 1) / 2) * frame.width, 3);
        expect(y).toBeCloseTo(((1 - v.y) / 2) * frame.height, 3);
      }
    }
  });

  it("chooses the frame by aspect", () => {
    expect(frameFor(2)).toBe(FRAMES.wide);
    expect(frameFor(0.8)).toBe(FRAMES.tall);
  });

  it("finds a convex outline", () => {
    const h = hull([
      [0, 0],
      [2, 0],
      [1, 1],
      [2, 2],
      [0, 2],
    ]);
    expect(h).toHaveLength(4);
  });
});

type Placed = ReturnType<typeof placeLabels>[number];

function checkLabels(
  labels: readonly Placed[],
  width: number,
  height: number,
  diameter: number
) {
  const r = diameter / 2;
  for (const l of labels) {
    // Inside the drawing.
    expect(l.x - r).toBeGreaterThanOrEqual(0);
    expect(l.y - r).toBeGreaterThanOrEqual(0);
    expect(l.x + r).toBeLessThanOrEqual(width);
    expect(l.y + r).toBeLessThanOrEqual(height);
    const own = Math.hypot(l.x - l.ax, l.y - l.ay);
    // Clear of its own part.
    expect(own).toBeGreaterThan(r);
    for (const o of labels) {
      if (o === l) continue;
      // Never on another letter.
      expect(Math.hypot(o.x - l.x, o.y - l.y)).toBeGreaterThanOrEqual(diameter);
      // Never covering another part, and nearer its own part than any other.
      const other = Math.hypot(o.ax - l.x, o.ay - l.y);
      expect(other).toBeGreaterThan(r);
      expect(other).toBeGreaterThan(own);
    }
  }
}

const SHAPES: ("wide" | "tall")[] = ["wide", "tall"];

describe("the lettered parts", () => {
  it("sit clear of each other and nearer their own part, in both frames", () => {
    for (const shape of SHAPES) {
      const e = engrave(shape);
      const frame = FRAMES[shape];
      expect(e.labels.map((l) => l.letter)).toEqual(PARTS.map((p) => p.letter));
      checkLabels(e.labels, e.width, e.height, frame.label);
    }
  });

  it("hold their rules for crowded and odd anchors", () => {
    const cases: { x: number; y: number }[][] = [
      [{ x: 500, y: 250 }],
      [
        { x: 100, y: 100 },
        { x: 130, y: 100 },
      ],
      Array.from({ length: 5 }, (_, i) => ({ x: 300 + i * 70, y: 250 })),
      Array.from({ length: 5 }, (_, i) => ({
        x: 500 + Math.cos(i * 1.3) * 120,
        y: 250 + Math.sin(i * 1.3) * 120,
      })),
    ];
    for (const anchors of cases) {
      const labels = placeLabels(
        anchors.map((a, i) => ({
          letter: PARTS[i]?.letter ?? "A",
          x: a.x,
          y: a.y,
          prefer: -Math.PI / 2,
        })),
        1000,
        500,
        26
      );
      expect(labels).toHaveLength(anchors.length);
      checkLabels(labels, 1000, 500, 26);
    }
  });
});

describe("the sample catalogue", () => {
  it("gives every project a figure on its own plate", () => {
    const c = collection(projects);
    expect(c.figures).toHaveLength(projects.length);
    expect(c.plates.map((p) => p.href)).toEqual(
      c.figures.map((f) => `/projects/${encodeURIComponent(f.slug)}`)
    );
    expect(collection([]).figures).toEqual([]);
  });
});
