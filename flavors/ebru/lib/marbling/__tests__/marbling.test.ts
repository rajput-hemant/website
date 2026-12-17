import { describe, expect, it } from "vitest";

import {
  decodeBoard,
  decodePull,
  encodeBoard,
  encodePull,
  itemSheet,
  sheetItem,
} from "../board";
import { MAX_OPS } from "../glsl";
import { apply, BARE, compile, inkAt, packOp, undo, type Op } from "../marble";
import { CROPS, pull } from "../raster";
import {
  familyOf,
  recipeLine,
  sheetFor,
  sheetsFor,
  type SheetSource,
} from "../sheet";

const source = (patch: Partial<SheetSource> = {}): SheetSource => ({
  slug: "alpha",
  name: "Alpha",
  status: "maintained",
  year: 2023,
  stack: 4,
  featured: false,
  ...patch,
});

const OPS: Op[] = [
  { kind: "drop", x: 1, y: 0.5, r: 0.2, ink: 0 },
  {
    kind: "comb",
    axis: 0,
    z: 0.2,
    lambda: 0.04,
    pitch: 0.12,
    offset: 0.03,
    alternate: true,
  },
  {
    kind: "comb",
    axis: 1,
    z: 0.1,
    lambda: 0.03,
    pitch: 0.1,
    offset: 0.01,
    alternate: false,
  },
  { kind: "wave", axis: 0, amp: 0.04, period: 0.8, phase: 1.1 },
  { kind: "vortex", x: 1, y: 0.5, angle: 2.4, lambda: 0.15 },
  {
    kind: "serpentine",
    axis: 1,
    z: 0.07,
    lambda: 0.05,
    pitch: 0.1,
    offset: 0.02,
    amp: 0.03,
    period: 0.3,
  },
];

describe("the marbling walk", () => {
  it("undoes every operation exactly: forward then back is the identity", () => {
    const packed = new Float64Array(8);
    for (const op of OPS.slice(1)) {
      packOp(op, packed, 0);
      for (let k = 0; k < 60; k++) {
        const x = 0.1 + ((k * 37) % 100) / 55;
        const y = ((k * 53) % 100) / 100;
        const p = { x, y };
        apply(op, p);
        expect(undo(packed, 0, 1, p)).toBe(BARE);
        // The serpentine is undone by a fixed point: exact to a thousandth.
        expect(p.x).toBeCloseTo(x, 3);
        expect(p.y).toBeCloseTo(y, 3);
      }
    }
  });

  it("moves points outside a drop outward and keeps area: a ring maps onto a ring", () => {
    const drop: Op = { kind: "drop", x: 1, y: 0.5, r: 0.1, ink: 2 };
    const p = { x: 1.3, y: 0.5 };
    apply(drop, p);
    // |P - C|^2 grows by exactly r^2.
    expect((p.x - 1) ** 2 + (p.y - 0.5) ** 2).toBeCloseTo(0.09 + 0.01, 10);
    const prog = compile([drop]);
    expect(inkAt(prog, 1.05, 0.5, { x: 0, y: 0 })).toBe(2);
    expect(inkAt(prog, 1.5, 0.5, { x: 0, y: 0 })).toBe(BARE);
  });

  it("renders a partial operation between the states before and after it", () => {
    const prog = compile([{ kind: "drop", x: 1, y: 0.5, r: 0.2, ink: 0 }]);
    const w = { x: 0, y: 0 };
    // Halfway, a drop has half its area: radius r / sqrt 2.
    expect(inkAt(prog, 1.13, 0.5, w, 0, 0.5)).toBe(0);
    expect(inkAt(prog, 1.15, 0.5, w, 0, 0.5)).toBe(BARE);
    expect(inkAt(prog, 1.15, 0.5, w)).toBe(0);
  });
});

describe("sheets from projects", () => {
  it("reads the family from status, tools and the feature", () => {
    expect(familyOf("archived", 1, false)).toBe("battal");
    expect(familyOf("maintained", 1, false)).toBe("gelgit");
    expect(familyOf("maintained", 3, false)).toBe("chevron");
    expect(familyOf("active", 2, false)).toBe("nonpareil");
    expect(familyOf("active", 6, false)).toBe("bouquet");
    expect(familyOf("maintained", 2, true)).toBe("nonpareil");
    expect(familyOf("wip", 2, false)).toBe("suminagashi");
    expect(familyOf("wip", 2, true)).toBe("nest");
  });

  it("is deterministic: the same project always pulls the same sheet", () => {
    const a = sheetFor(source(), 3, 2025);
    const b = sheetFor(source(), 3, 2025);
    expect(b).toEqual(a);
    const crop = CROPS.square;
    expect(pull(b.ops, b.inks, b.paper, 24, 24, crop)).toEqual(
      pull(a.ops, a.inks, a.paper, 24, 24, crop)
    );
    expect(sheetFor(source({ slug: "beta" }), 3, 2025).key).not.toBe(a.key);
  });

  it("finer tools give a finer comb, and every sheet fits the shader's ops", () => {
    const few = sheetFor(source({ status: "active", stack: 1 }), 0, 2025);
    const many = sheetFor(source({ status: "active", stack: 9 }), 0, 2025);
    expect(many.pitch ?? 0).toBeLessThan(few.pitch ?? 0);
    const all: SheetSource[] = [];
    for (const status of ["archived", "maintained", "active", "wip"]) {
      for (const stack of [0, 3, 6, 12]) {
        for (const featured of [false, true]) {
          for (const year of [null, 2012, 2025]) {
            all.push(
              source({
                slug: `${status}-${stack}`,
                status,
                stack,
                featured,
                year,
              })
            );
          }
        }
      }
    }
    for (const s of sheetsFor(all)) {
      expect(s.ops.length).toBeLessThanOrEqual(MAX_OPS);
      expect(s.inks.length).toBeGreaterThan(1);
      expect(recipeLine(s)).toMatch(/drops/);
    }
  });

  it("leaves no paper bare on a stone or a combed sheet: the ground fills the veins", () => {
    const cases: Partial<SheetSource>[] = [
      { status: "archived", stack: 1, year: 2025 },
      { status: "archived", stack: 4, year: 2018 },
      { status: "maintained", stack: 4, year: 2023 },
      { status: "active", stack: 3, year: 2024 },
      { status: "active", stack: 6, featured: true, year: 2025 },
    ];
    for (const patch of cases) {
      const s = sheetFor(source(patch), 1, 2025);
      const prog = compile(s.ops);
      const p = { x: 0, y: 0 };
      let bare = 0;
      for (let i = 0; i < 400; i++) {
        const x = 0.05 + (i % 20) * 0.1;
        const y = 0.025 + Math.floor(i / 20) * 0.05;
        if (inkAt(prog, x, y, p) === BARE) bare++;
      }
      expect(bare).toBe(0);
      // The first pot is the ground: the most ink a sheet takes is the set.
      expect(s.inks.length).toBeLessThanOrEqual(5);
    }
  });

  it("throws an old stone finer than a new one", () => {
    const fresh = sheetFor(source({ status: "archived", year: 2025 }), 0, 2025);
    const old = sheetFor(source({ status: "archived", year: 2019 }), 0, 2025);
    expect(old.drops).toBeGreaterThan(fresh.drops);
  });

  it("presses a plain stone's last three colours into stones, none taking the sheet", () => {
    for (const year of [2025, 2019]) {
      const s = sheetFor(
        source({ status: "archived", stack: 3, year }),
        2,
        2025
      );
      expect(s.family).toBe("battal");
      const prog = compile(s.ops);
      const p = { x: 0, y: 0 };
      const share = new Array<number>(s.inks.length).fill(0);
      const n = 40 * 20;
      for (let i = 0; i < n; i++) {
        const k = inkAt(
          prog,
          0.025 + (i % 40) * 0.05,
          0.025 + Math.floor(i / 40) * 0.05,
          p
        );
        if (k >= 0) share[k] = (share[k] ?? 0) + 1 / n;
      }
      const stones = share.slice(-3);
      for (const f of stones) {
        expect(f).toBeGreaterThan(0.1);
        expect(f).toBeLessThan(0.55);
      }
      // The ground is pressed into veins.
      expect(share[0] ?? 1).toBeLessThan(0.25);
    }
  });

  it("lets the bouquet's rows of fans drift, by shears that undo exactly", () => {
    const s = sheetFor(source({ status: "active", stack: 6 }), 0, 2025);
    const at = s.ops.findIndex((op) => op.kind === "serpentine");
    const drift = s.ops.slice(at + 1);
    expect(drift.map((op) => (op.kind === "wave" ? op.axis : -1))).toEqual([
      1, 0,
    ]);
    const prog = compile(drift);
    const p = { x: 0.73, y: 0.41 };
    for (const op of drift) apply(op, p);
    for (let i = drift.length - 1; i >= 0; i--) undo(prog, i, 1, p);
    expect(p.x).toBeCloseTo(0.73, 9);
    expect(p.y).toBeCloseTo(0.41, 9);
  });

  it("keeps the bouquet's swing under its tine's reach, so the walk back is exact", () => {
    const s = sheetFor(source({ status: "active", stack: 6 }), 0, 2025);
    expect(s.family).toBe("bouquet");
    const swing = s.ops.find((op) => op.kind === "serpentine");
    if (swing?.kind !== "serpentine") throw new Error("no bouquet comb");
    const reach =
      (swing.z / swing.lambda) * swing.amp * ((2 * Math.PI) / swing.period);
    expect(reach).toBeLessThan(1);
    // Forward then back lands where it started.
    const prog = compile([swing]);
    const p = { x: 0.73, y: 0.41 };
    apply(swing, p);
    undo(prog, 0, 1, p);
    expect(p.x).toBeCloseTo(0.73, 4);
    expect(p.y).toBeCloseTo(0.41, 4);
  });
});

describe("the board and pulls", () => {
  it("round-trips the page's sheets and focus", () => {
    const sources = [
      source(),
      source({ slug: "b", status: "wip", year: null, featured: true }),
    ];
    const board = decodeBoard(encodeBoard(sources, 1));
    expect(board.focus).toBe(1);
    expect(board.sources.map((s) => s.slug)).toEqual(["alpha", "b"]);
    expect(decodeBoard("not json").sources).toEqual([]);
    const p = decodePull(
      encodePull({ source: sources[1] ?? source(), index: 4, latest: 2025 })
    );
    expect(p?.index).toBe(4);
    expect(p?.source.status).toBe("wip");
    expect(decodePull("[1,2]")).toBeNull();
    expect(itemSheet(sheetItem(7))).toBe(7);
    expect(itemSheet("cloud:2")).toBe(-1);
  });
});
