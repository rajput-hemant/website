import {
  boardShape,
  dropBoard,
  encodeBoard,
  footprint,
  parseBoard,
  phaseDates,
  phasingPlan,
  pieces,
  SITE_D,
  SITE_W,
  siteOf,
  sitePlan,
  soloBoard,
  towerBoard,
  type Block,
} from "@/flavors/maquette/lib/model";
import { describe, expect, it } from "vitest";

import { experience } from "@/content/fallback/experience";
import { projects } from "@/content/fallback/projects";
import { orderProjectsForCatalog } from "@/lib/data/project-order";

const today = new Date(2026, 8, 26);
const all = pieces(orderProjectsForCatalog(projects), today);

const apart = (a: Block, b: Block) =>
  a.i + a.cols + 1 <= b.i ||
  b.i + b.cols + 1 <= a.i ||
  a.j + a.rows + 1 <= b.j ||
  b.j + b.rows + 1 <= a.j;

describe("pieces", () => {
  it("cuts each project to the rule: storeys by age, bays by stack", () => {
    const bySlug = new Map(all.map((p) => [p.project.name, p]));
    expect(bySlug.get("Infinitunes")).toMatchObject({
      storeys: 4,
      bays: 8,
      cols: 4,
      rows: 2,
    });
    expect(bySlug.get("JioSaavn API")).toMatchObject({ storeys: 3, bays: 3 });
    expect(bySlug.get("Lipi")?.finish.material).toBe("wood");
    expect(bySlug.get("JioSaavn API")?.finish.material).toBe("grey");
    expect(bySlug.get("leetcode")).toMatchObject({ cols: 5, rows: 1 });
  });

  it("lays bays out in one row up to five, then two", () => {
    expect(footprint(0)).toEqual({ cols: 1, rows: 1 });
    expect(footprint(5)).toEqual({ cols: 5, rows: 1 });
    expect(footprint(7)).toEqual({ cols: 4, rows: 2 });
  });
});

describe("sitePlan", () => {
  for (const allFinished of [false, true]) {
    it(`places every piece on the site, a bay apart (allFinished ${allFinished})`, () => {
      const { blocks } = sitePlan(all, { allFinished });
      expect(blocks).toHaveLength(all.length);
      for (const b of blocks) {
        expect(b.i + b.cols).toBeLessThanOrEqual(SITE_W);
        expect(b.j + b.rows).toBeLessThanOrEqual(SITE_D);
      }
      blocks.forEach((a, x) =>
        blocks.slice(x + 1).forEach((b) => expect(apart(a, b)).toBe(true))
      );
    });
  }

  it("keeps only the featured pieces in material on the home model", () => {
    const { blocks } = sitePlan(all);
    const inMaterial = blocks.filter((b) => b.material !== "foam");
    expect(inMaterial).toHaveLength(all.filter((p) => p.featured).length);
    expect(
      blocks.filter((b) => b.material === "foam").every((b) => b.storeys === 1)
    ).toBe(true);
  });
});

describe("board encoding", () => {
  it("round-trips a board", () => {
    const board = sitePlan(all, { focus: "lipi" });
    expect(parseBoard(encodeBoard(board))).toEqual(board);
  });

  it("drops malformed entries", () => {
    expect(parseBoard("x|a,1,1,1,z,0,0;b,2,1,3,c,1,1").blocks).toEqual([
      { id: "b", cols: 2, rows: 1, storeys: 3, material: "card", i: 1, j: 1 },
    ]);
    expect(parseBoard(null)).toEqual({ blocks: [], focus: null });
  });
});

describe("phasingPlan", () => {
  const plan = phasingPlan(experience, today);

  it("puts every role on one axis from the first start to now", () => {
    expect(plan.phases).toHaveLength(experience.length);
    for (const p of plan.phases) {
      expect(p.start).toBeGreaterThanOrEqual(0);
      expect(p.start + p.span).toBeLessThanOrEqual(1.0001);
    }
    expect(plan.ticks[0]?.label).toBe(plan.from);
    expect(plan.ticks.at(-1)?.label).toBe("Now");
    expect(plan.phases.filter((p) => p.current)).toHaveLength(
      experience.filter((r) => !r.endDate).length
    );
  });

  it("keeps a phone's year marks clear of the end labels", () => {
    // Jun 2024 to Dec 2026: 2025 sits a fifth of the way in, 2026 past half;
    // on the phone's full-width axis both clear the end labels.
    const marks = phasingPlan(experience, new Date("2026-12-16")).ticks;
    expect(marks.map((t) => [t.label, t.phone])).toEqual([
      ["Jun 2024", true],
      ["2025", true],
      ["2026", true],
      ["Now", true],
    ]);
  });

  it("numbers phases from the oldest", () => {
    const oldest = plan.phases.find((p) => p.n === 1);
    const starts = experience.map((r) => r.startDate).sort();
    expect(oldest?.role.startDate).toBe(starts[0]);
  });

  it("prints dates as year-month", () => {
    const role = experience[0];
    if (role)
      expect(phaseDates(role)).toMatch(/^\d{4}-\d{2} to (now|\d{4}-\d{2})$/);
  });

  it("builds the career as one building: a storey per role, oldest at the foot", () => {
    const tower = towerBoard(plan);
    expect(tower.blocks).toHaveLength(experience.length);
    const bases = tower.blocks.map((b) => b.base ?? 0);
    expect(new Set(bases).size).toBe(bases.length);
    const oldest = [...plan.phases].sort((a, b) => a.n - b.n)[0];
    expect(
      tower.blocks.find((b) => b.base === 0 || b.base === undefined)?.id
    ).toBe(oldest?.role.id);
    const current = plan.phases.find((p) => p.current);
    if (current) {
      expect(tower.blocks.find((b) => b.id === current.role.id)?.material).toBe(
        "wood"
      );
    }
  });

  it("keeps one clear bay between every storey and the tower's site edge", () => {
    for (const roles of [
      experience,
      experience.slice(0, 1),
      experience.slice(0, 3),
    ]) {
      const tower = towerBoard(phasingPlan(roles, today));
      const site = siteOf(tower);
      for (const b of tower.blocks) {
        expect(b.i).toBeGreaterThanOrEqual(1);
        expect(b.j).toBeGreaterThanOrEqual(1);
        expect(b.i + b.cols).toBeLessThanOrEqual(site.w - 1);
        expect(b.j + b.rows).toBeLessThanOrEqual(site.d - 1);
      }
    }
  });
});

describe("boards for one page", () => {
  it("round-trips a stacked tower and its own site through the board string", () => {
    const tower = towerBoard(phasingPlan(experience, today));
    const back = parseBoard(encodeBoard(tower));
    expect(back.site).toEqual(tower.site);
    expect(back.blocks.map((b) => b.base ?? 0)).toEqual(
      tower.blocks.map((b) => b.base ?? 0)
    );
  });

  it("stands one piece alone on a turntable a bay clear all round", () => {
    const piece = all[0];
    if (!piece) throw new Error("no pieces");
    const solo = soloBoard(piece);
    const site = siteOf(solo);
    const [b] = solo.blocks;
    expect(solo.focus).toBe(piece.project.slug);
    expect(b).toMatchObject({ i: 1, j: 1, storeys: piece.storeys });
    expect(site.w - (b?.cols ?? 0)).toBe(2);
    expect(site.d - (b?.rows ?? 0)).toBe(2);
    expect(parseBoard(encodeBoard(solo)).site).toEqual(site);
  });

  it("keeps a dropped block's id as later ones arrive, so only the new one falls", () => {
    const one = dropBoard([{ i: 3, j: 2, n: 1 }]);
    const two = dropBoard([
      { i: 3, j: 2, n: 1 },
      { i: 7, j: 4, n: 2 },
    ]);
    expect(two.blocks[0]?.id).toBe(one.blocks[0]?.id);
    expect(two.blocks[1]?.material).toBe("foam");
  });

  it("tells a new focus from a new board", () => {
    const board = encodeBoard(sitePlan(all, { allFinished: true }));
    const focused = encodeBoard({
      ...parseBoard(board),
      focus: all[2]?.project.slug ?? null,
    });
    expect(boardShape(focused)).toBe(boardShape(board));
    expect(focused).not.toBe(board);
  });
});
