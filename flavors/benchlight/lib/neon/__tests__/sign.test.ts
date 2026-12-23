import {
  decodeBoard,
  encodeBoard,
  itemSign,
  signItem,
} from "@/flavors/benchlight/lib/neon/board";
import { GLYPHS } from "@/flavors/benchlight/lib/neon/font";
import {
  COOL,
  coolAt,
  glowAt,
  SETTLE,
  strikeAt,
  type Glow,
} from "@/flavors/benchlight/lib/neon/ignite";
import { dist, lengthOf } from "@/flavors/benchlight/lib/neon/path";
import { sheetOf } from "@/flavors/benchlight/lib/neon/pattern";
import { isLit, thrown } from "@/flavors/benchlight/lib/neon/power";
import {
  diameterFor,
  endsOf,
  fillFor,
  legendOf,
  signFor,
  signsFor,
  type SignSource,
} from "@/flavors/benchlight/lib/neon/sign";
import { drawingOf } from "@/flavors/benchlight/lib/neon/svg";
import { KIND, tubeMesh, unitPath } from "@/flavors/benchlight/lib/neon/tube";
import { describe, expect, it } from "vitest";

/** A value the test knows is there: fails loudly if it is not. */
function must<T>(value: T | null | undefined): T {
  if (value === null || value === undefined) throw new Error("missing");
  return value;
}

const source = (over: Partial<SignSource> = {}): SignSource => ({
  slug: "infinitunes",
  name: "Infinitunes",
  status: "maintained",
  stack: 8,
  featured: true,
  ...over,
});

const SOURCES: SignSource[] = [
  source(),
  source({
    slug: "calc",
    name: "Calculator",
    status: "active",
    stack: 2,
    featured: false,
  }),
  source({
    slug: "wip",
    name: "Half Built Thing",
    status: "wip",
    stack: 3,
    featured: false,
  }),
  source({
    slug: "old",
    name: "A Very Long Archived Project Name",
    status: "archived",
    stack: 4,
    featured: true,
  }),
  source({
    slug: "sym",
    name: "C++ / Rust (2024)?",
    status: "active",
    stack: 0,
    featured: false,
  }),
];

describe("a sign's legend", () => {
  it("keeps a short name on one line, lower case", () => {
    expect(legendOf("Infinitunes", "x")).toEqual({
      lines: ["infinitunes"],
      monogram: false,
    });
  });

  it("breaks a longer name into two lines", () => {
    const { lines, monogram } = legendOf("JioSaavn API wrapper", "x");
    expect(monogram).toBe(false);
    expect(lines.length).toBe(2);
    for (const line of lines) expect(line.length).toBeLessThanOrEqual(12);
  });

  it("bends a name too long for two lines as a monogram of its initials", () => {
    expect(legendOf("A Very Long Archived Project Name", "x")).toEqual({
      lines: ["avl"],
      monogram: true,
    });
  });

  it("drops what the font cannot bend, and falls back on the slug", () => {
    const { lines } = legendOf("C++ / Rust (2024)?", "x");
    for (const ch of lines.join(""))
      expect(ch === " " || Object.hasOwn(GLYPHS, ch)).toBe(true);
    expect(legendOf("***", "my-slug").lines).toEqual(["my slug"]);
  });
});

describe("gas, glass and bore", () => {
  it("picks the gas from the status", () => {
    expect(fillFor("active").gas).toBe("Neon");
    expect(fillFor("maintained").key).toBe("mercury-clear");
    expect(fillFor("wip").coat).toBe(true);
    expect(fillFor("archived").glass).toBe("canary");
  });

  it("picks the bore from the tools", () => {
    expect(diameterFor(0)).toBe(10);
    expect(diameterFor(2)).toBe(10);
    expect(diameterFor(3)).toBe(12);
    expect(diameterFor(4)).toBe(12);
    expect(diameterFor(5)).toBe(15);
  });
});

describe("a bent sign", () => {
  it("is deterministic: the same project always bends the same", () => {
    const a = signsFor(SOURCES);
    const b = signsFor(SOURCES.map((s) => ({ ...s })));
    expect(JSON.stringify(a)).toBe(JSON.stringify(b));
    expect(drawingOf(must(a[0]))).toEqual(drawingOf(must(b[0])));
  });

  it("bends every unit as one continuous tube", () => {
    for (const sign of signsFor(SOURCES)) {
      for (const unit of sign.units) {
        expect(unit.runs.length).toBeGreaterThan(0);
        for (let i = 1; i < unit.runs.length; i++) {
          const prev = must(unit.runs[i - 1]).points;
          const next = must(unit.runs[i]).points;
          // Each run starts where the last one ended: no break in the glass.
          expect(dist(must(prev[prev.length - 1]), must(next[0]))).toBeLessThan(
            1e-6
          );
          // Lit and painted runs alternate: a back-bend is between two lit runs.
          expect(must(unit.runs[i]).lit).not.toBe(must(unit.runs[i - 1]).lit);
        }
        for (const run of unit.runs) {
          for (let j = 1; j < run.points.length; j++) {
            // No jump inside a run either.
            expect(
              dist(must(run.points[j - 1]), must(run.points[j]))
            ).toBeLessThan(4);
          }
        }
        // Electrodes weld on to lit glass at both ends.
        expect(must(unit.runs[0]).lit).toBe(true);
        expect(must(unit.runs.at(-1)).lit).toBe(true);
      }
    }
  });

  it("paints a back-bend wherever the tube passes between letters", () => {
    const sign = signFor(source({ name: "abc", featured: false }), 0);
    const painted = must(sign.units[0]).runs.filter((r) => !r.lit).length;
    expect(painted).toBeGreaterThanOrEqual(2);
    expect(sign.stats.backBends).toBe(painted * 2);
  });

  it("gives a featured project a swash in a second gas, on its own electrodes", () => {
    const featured = signFor(source(), 0);
    const plain = signFor(source({ featured: false }), 0);
    expect(featured.units.map((u) => u.role)).toEqual(["legend", "swash"]);
    expect(must(featured.units[1]).fill.key).not.toBe(
      must(featured.units[0]).fill.key
    );
    expect(featured.stats.electrodes).toBe(4);
    expect(plain.stats.electrodes).toBe(2);
    expect(featured.stats.tube).toBeGreaterThan(plain.stats.tube);
  });

  it("is fatter, and wider, in a bigger bore", () => {
    const thin = signFor(source({ stack: 1, featured: false }), 0);
    const fat = signFor(source({ stack: 9, featured: false }), 0);
    expect(fat.radius).toBeGreaterThan(thin.radius);
    expect(fat.box.x1 - fat.box.x0).toBeGreaterThan(thin.box.x1 - thin.box.x0);
  });

  it("measures its glass from its own geometry", () => {
    const sign = signFor(source(), 0);
    const lit = sign.units.flatMap((u) => u.runs.filter((r) => r.lit));
    const total = lit.reduce((n, r) => n + lengthOf(r.points), 0);
    expect(sign.stats.lit).toBe(Math.round(total * 64));
  });

  it("draws the same geometry the bench bends", () => {
    const sign = signFor(source(), 0);
    const drawing = drawingOf(sign);
    expect(drawing.units.length).toBe(sign.units.length);
    const ends = endsOf(must(sign.units[0]));
    const weld = must(must(drawing.units[0]).electrodes[0]);
    expect(weld.x).toBeCloseTo(must(ends).start.x * 100, -0.3);
    expect(weld.y).toBeCloseTo(-must(ends).start.y * 100, -0.3);
  });
});

describe("the sheet", () => {
  it("holds the whole sign, padded to the frame", () => {
    const sign = signFor(source(), 0);
    for (const aspect of [0, 0.8, 1, 2]) {
      const sheet = sheetOf(sign, aspect);
      expect(sheet.x0).toBeLessThan(sign.box.x0);
      expect(sheet.x1).toBeGreaterThan(sign.box.x1);
      expect(sheet.y0).toBeLessThan(sign.box.y0);
      expect(sheet.y1).toBeGreaterThan(sign.box.y1);
      if (aspect > 0)
        expect((sheet.x1 - sheet.x0) / (sheet.y1 - sheet.y0)).toBeCloseTo(
          aspect
        );
    }
  });
});

describe("the tube's mesh", () => {
  it("is glass, paint, electrodes and leads, all indices in range", () => {
    const sign = signFor(source(), 0);
    const mesh = tubeMesh(sign, 8);
    const count = mesh.positions.length / 3;
    expect(mesh.normals.length).toBe(mesh.positions.length);
    expect(mesh.kind.length).toBe(count);
    expect(mesh.fill.length).toBe(count);
    let max = 0;
    for (const i of mesh.indices) max = Math.max(max, i);
    expect(max).toBeLessThan(count);
    const kinds = new Set(mesh.kind);
    for (const k of [KIND.glass, KIND.paint, KIND.electrode, KIND.wire])
      expect(kinds.has(k)).toBe(true);
    for (const v of mesh.positions) expect(Number.isFinite(v)).toBe(true);
  });

  it("is the same every time", () => {
    const sign = signFor(source(), 0);
    expect(tubeMesh(sign, 8).positions).toEqual(tubeMesh(sign, 8).positions);
  });

  it("runs as one path through every unit, with no gaps", () => {
    const sign = signFor(source(), 0);
    for (const unit of sign.units) {
      const path = unitPath(unit, 0.1);
      for (let i = 1; i < path.length; i++)
        expect(dist(must(path[i - 1]), must(path[i]))).toBeLessThan(4);
    }
  });
});

describe("ignition", () => {
  const glow: Glow = { level: 0, colour: 0, done: false };

  it("is dark before the switch and stutters before it strikes", () => {
    expect(glowAt(-0.1, "neon", 3, glow).level).toBe(0);
    let flickers = 0;
    let prev = 0;
    for (let t = 0; t < strikeAt(3); t += 0.002) {
      const l = glowAt(t, "neon", 3, glow).level;
      if (l > 0 && prev === 0) flickers++;
      prev = l;
    }
    expect(flickers).toBeGreaterThanOrEqual(2);
  });

  it("settles, and says so, for each gas", () => {
    const gases: ("neon" | "mercury")[] = ["neon", "mercury"];
    for (const warm of gases) {
      const g = glowAt(SETTLE[warm], warm, 7, glow);
      expect(g.done).toBe(true);
      expect(g.level).toBe(1);
    }
  });

  it("lets mercury come up from argon's colour, and neon at once", () => {
    const t = strikeAt(5) + 0.05;
    expect(glowAt(t, "mercury", 5, glow).colour).toBeLessThan(0.5);
    expect(glowAt(t, "neon", 5, glow).colour).toBe(1);
  });

  it("is the same flicker for the same sign", () => {
    const a: number[] = [];
    const b: number[] = [];
    for (let t = 0; t < 1; t += 0.01) {
      a.push(glowAt(t, "neon", 11, glow).level);
      b.push(glowAt(t, "neon", 11, glow).level);
    }
    expect(a).toEqual(b);
  });

  it("goes out quickly", () => {
    expect(coolAt(0, 1)).toBe(1);
    expect(coolAt(COOL, 1)).toBe(0);
  });
});

describe("the switch and the board", () => {
  it("lights a pointed sign unless the switch is off, and the night's sign on auto", () => {
    expect(isLit("auto", false, false)).toBe(false);
    expect(isLit("auto", false, true)).toBe(true);
    expect(isLit("auto", true, false)).toBe(true);
    expect(isLit("on", false, false)).toBe(true);
    expect(isLit("off", true, true)).toBe(false);
    expect(thrown(true)).toBe("off");
    expect(thrown(false)).toBe("on");
  });

  it("round-trips the board and reads anything malformed as empty", () => {
    const board = decodeBoard(encodeBoard(SOURCES, 2));
    expect(board.sources).toEqual(SOURCES);
    expect(board.focus).toBe(2);
    expect(decodeBoard(encodeBoard(SOURCES, 99)).focus).toBe(-1);
    expect(decodeBoard("{nope")).toEqual({
      sources: [],
      focus: -1,
      phone: -1,
      bend: false,
    });
    expect(decodeBoard(null).sources).toEqual([]);
    // A phone's sign defaults to the page's own; a bending bench says so.
    expect(decodeBoard(encodeBoard(SOURCES, 2)).phone).toBe(2);
    expect(decodeBoard(encodeBoard(SOURCES, 2, 0)).phone).toBe(0);
    expect(decodeBoard(encodeBoard(SOURCES, 2, 99)).phone).toBe(2);
    expect(decodeBoard(encodeBoard(SOURCES, 0)).bend).toBe(false);
    expect(decodeBoard(encodeBoard(SOURCES, 0, 0, true)).bend).toBe(true);
  });

  it("names its scene items", () => {
    expect(itemSign(signItem(4))).toBe(4);
    expect(itemSign("sheet:1")).toBe(-1);
    expect(itemSign(undefined)).toBe(-1);
  });
});
