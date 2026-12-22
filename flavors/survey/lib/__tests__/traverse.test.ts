import {
  buildRelief,
  heightAt,
  LANE_BOTTOM,
  LANE_TOP,
  SHEET,
} from "@/flavors/survey/lib/relief";
import { cut, yearTicks } from "@/flavors/survey/lib/section";
import {
  bearing,
  rolesCrossed,
  traverseLandmarks,
  traverseProfile,
  traverseSkyline,
  yearsApart,
} from "@/flavors/survey/lib/traverse";
import { describe, expect, it } from "vitest";

import { experience } from "@/content/fallback/experience";
import { projects } from "@/content/fallback/projects";

const relief = buildRelief(experience, projects, new Date(2026, 8, 20));
const [a, b] = relief.sites;
if (!a || !b) throw new Error("the fallback sheet needs two sites");

describe("traverse", () => {
  it("reads bearings clockwise from north", () => {
    expect(bearing({ x: 0, p: 10 }, { x: 0, p: 0 })).toBe(0);
    expect(bearing({ x: 0, p: 0 }, { x: 10, p: 0 })).toBe(90);
    expect(bearing({ x: 0, p: 0 }, { x: 0, p: 10 })).toBe(180);
    expect(bearing({ x: 0, p: 0 }, { x: -10, p: 0 })).toBe(270);
  });

  it("tells distance between sites in whole years, never invented months", () => {
    expect(yearsApart({ year: 2023 }, { year: 2023 })).toBe("the same year");
    expect(yearsApart({ year: 2023 }, { year: 2024 })).toBe("1 year east");
    expect(yearsApart({ year: 2025 }, { year: 2022 })).toBe("3 years west");
  });

  it("walks north from the site to the neat line over the real ground", () => {
    const ground = traverseProfile(relief, a, 8);
    expect(ground).toHaveLength(9);
    expect(ground[0]?.t).toBe(0);
    expect(ground.at(-1)?.t).toBe(1);
    for (const g of ground) {
      expect(g.h).toBe(heightAt(relief.summits, a.x, a.p * (1 - g.t)));
    }
  });

  it("names only roles whose hills stand in the site's column", () => {
    for (const s of rolesCrossed(relief, a)) {
      expect(heightAt([s], a.x, s.p)).toBeGreaterThanOrEqual(2);
    }
  });
});

describe("section", () => {
  const hills = relief.summits.map(({ x, p, sx, h, company }) => ({
    x,
    p,
    sx,
    h,
    company,
  }));
  const top = Math.max(...relief.summits.map((s) => s.h));

  it("crosses each hill at the height the relief has there", () => {
    const summit = relief.summits[0];
    if (!summit) throw new Error("no summits");
    const section = cut(hills, summit.p, 40, 990, top);
    const crest = section.crests.find((c) => c.company === summit.company);
    expect(crest?.h).toBe(summit.h);
    expect(section.fill.startsWith(section.line)).toBe(true);
  });

  it("is level ground well clear of the employment lanes", () => {
    const south = cut(hills, LANE_BOTTOM + 200, 40, 990, top);
    expect(south.crests).toEqual([]);
    expect(LANE_TOP).toBeLessThan(LANE_BOTTOM);
  });

  it("letters crests that would touch on rows of their own", () => {
    // Along every northing, no two names share a row within reach.
    for (let p = 0; p <= LANE_BOTTOM + 40; p += 4) {
      const { crests } = cut(hills, p, 40, 990, top);
      for (const c of crests) {
        for (const o of crests) {
          if (o === c || o.row !== c.row) continue;
          const reach = ((c.company.length + o.company.length) * 0.8 + 3) / 200;
          const close = Math.abs(o.at - c.at) < reach;
          const level = Math.abs(o.h - c.h) * (94 / top) < 16;
          expect(close && level, `${c.company} and ${o.company} at ${p}`).toBe(
            false
          );
        }
      }
    }
  });

  it("does not tick the year that starts at the coast", () => {
    // In December the coast is the first of January.
    const december = buildRelief(experience, projects, new Date(2026, 11, 20));
    const ticks = yearTicks(december, 40, december.coast);
    for (const tick of ticks) expect(tick.at).toBeLessThan(1);
  });

  it("ticks each year that falls inside the span", () => {
    const ticks = yearTicks(relief, 40, 990);
    expect(ticks[0]?.label).toBe(String(relief.from));
    for (const tick of ticks) {
      expect(tick.at).toBeGreaterThanOrEqual(0);
      expect(tick.at).toBeLessThanOrEqual(1);
    }
  });
});

describe("traverse landmarks", () => {
  it("never puts the skyline below the walk itself", () => {
    const walk = traverseProfile(relief, a, 16);
    traverseSkyline(relief, a, 16).forEach((g, i) => {
      expect(g.h).toBeGreaterThanOrEqual((walk[i]?.h ?? 0) - 1e-9);
    });
  });

  it("passes the boundary, and the year's other sites north of this one", () => {
    for (const site of relief.sites) {
      const marks = traverseLandmarks(relief, site);
      const boundary = marks.find((m) => m.kind === "boundary");
      expect(boundary?.t).toBeCloseTo(1 - SHEET.BOUNDARY / site.p, 9);
      const passed = marks.filter((m) => m.kind === "site").map((m) => m.label);
      const expected = relief.sites
        .filter((s) => s.year === site.year && s.p < site.p)
        .map((s) => s.name);
      expect(passed.sort()).toEqual(expected.sort());
      for (const m of marks) {
        expect(m.t).toBeGreaterThan(0);
        expect(m.t).toBeLessThanOrEqual(1);
      }
    }
  });
});
