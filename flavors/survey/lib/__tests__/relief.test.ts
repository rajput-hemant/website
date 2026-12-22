import {
  buildRelief,
  contour,
  gridRef,
  heightAt,
  labelBox,
  levels,
  markBox,
  readout,
  readoutPlacement,
  ringPath,
  screenY,
  SHEET,
  sheetBoxes,
  siteLabelBox,
} from "@/flavors/survey/lib/relief";
import { describe, expect, it } from "vitest";

import { experience } from "@/content/fallback/experience";
import { projects } from "@/content/fallback/projects";
import { formatTenure } from "@/lib/format";

const first = projects[0];
if (!first) throw new Error("fallback projects are empty");

const today = new Date(2026, 8, 20);
const relief = buildRelief(experience, projects, today);
// September, and December, when the sheet runs on to the end of next year.
const sheets: [string, typeof relief][] = [
  ["September", relief],
  ["December", buildRelief(experience, projects, new Date(2026, 11, 20))],
];

describe("buildRelief", () => {
  it("spans the first surveyed year to the end of this one", () => {
    expect(relief.from).toBe(2022);
    expect(relief.to).toBe(2027);
    expect(relief.coast).toBeGreaterThan(SHEET.X0);
    expect(relief.coast).toBeLessThan(SHEET.X1);
  });

  it("keeps at least two months of sea past the coast at the year's end", () => {
    for (const month of [9, 10, 11]) {
      const late = buildRelief(experience, projects, new Date(2026, month, 20));
      const sea = ((SHEET.X1 - late.coast) / late.yearW) * 12;
      expect(sea).toBeGreaterThanOrEqual(2 - 1e-9);
    }
    expect(buildRelief(experience, projects, new Date(2026, 11, 20)).to).toBe(
      2028
    );
  });

  it("ignores projects with a null year so eastings match real Sanity data", () => {
    const withUnsetYear = [
      ...projects,
      {
        ...first,
        id: "draft-site",
        slug: "draft-site",
        name: "Draft site",
        year: null,
      },
    ];
    const r = buildRelief(experience, withUnsetYear, today);
    expect(r.from).toBe(2022);
    expect(r.yearW).toBeCloseTo(relief.yearW, 5);
    expect(r.coast).toBeCloseTo(relief.coast, 5);
    for (const s of r.summits) expect(s.x).toBeLessThan(SHEET.X1 - 20);
  });

  it("keeps every summit on the sheet when today is before the last role", () => {
    const early = buildRelief(experience, projects, new Date(2024, 8, 15));
    expect(early.to).toBeGreaterThanOrEqual(2027);
    expect(early.yearW).toBeCloseTo(relief.yearW, 5);
    for (const s of early.summits) {
      expect(s.x).toBeGreaterThan(SHEET.X0);
      expect(s.x).toBeLessThan(SHEET.X1);
    }
    for (const site of early.sites) {
      expect(site.x).toBeGreaterThan(SHEET.X0);
      expect(site.x).toBeLessThan(SHEET.X1);
    }
  });

  it("makes each hill as high as its months in the role", () => {
    const h = Object.fromEntries(relief.summits.map((s) => [s.id, s.h]));
    expect(h).toMatchObject({ proghit: 17, fastlane: 16, zunta: 9, mixr: 8 });
    expect(relief.summits.find((s) => s.id === "zunta")?.current).toBe(true);
  });

  it("counts every height as the resume counts the role", () => {
    const tenure = (months: number) =>
      [
        months >= 12
          ? `${Math.floor(months / 12)} yr${months >= 24 ? "s" : ""}`
          : "",
        months % 12 ? `${months % 12} mo${months % 12 > 1 ? "s" : ""}` : "",
      ]
        .filter(Boolean)
        .join(" ");
    for (const role of experience) {
      const s = relief.summits.find((summit) => summit.id === role.id);
      expect(tenure(s?.h ?? 0)).toBe(
        formatTenure(role.startDate, role.endDate ?? today)
      );
    }
  });

  it("gives every site and summit its own grid ref", () => {
    const siteRefs = relief.sites.map((s) => s.ref);
    expect(new Set(siteRefs).size).toBe(siteRefs.length);
    const summitRefs = relief.summits.map((s) => gridRef(relief, s.x, s.p));
    expect(new Set(summitRefs).size).toBe(summitRefs.length);
    expect(siteRefs.every((ref) => /^\d{3} \d{3}$/.test(ref))).toBe(true);
  });

  it("lists sites in grid order: easting, then northing", () => {
    const refs = relief.sites.map((s) => s.ref);
    expect(refs).toEqual([...refs].sort());
  });

  it.each(sheets)(
    "letters every site clear of every other name and mark (%s)",
    (_when, relief) => {
      const touch = (
        a: ReturnType<typeof labelBox>,
        b: ReturnType<typeof labelBox>
      ) => a.x0 < b.x1 && b.x0 < a.x1 && a.y0 < b.y1 && b.y0 < a.y1;
      const others = sheetBoxes(relief);
      for (const site of relief.sites) {
        const own = siteLabelBox(site, site.side);
        const clashes = others.filter(
          (box) =>
            box.x0 !== own.x0 &&
            !(box.x0 === site.x - 8 && box.y0 === screenY(site.p) - 8) &&
            touch(own, box)
        );
        expect(clashes, site.name).toHaveLength(0);
        expect(own.x1).toBeLessThanOrEqual(SHEET.X1 + 40);
      }
    }
  );

  it("keeps every summit north of the boundary and every site south of it", () => {
    for (const s of relief.summits) expect(s.p).toBeLessThan(SHEET.BOUNDARY);
    for (const s of relief.sites) expect(s.p).toBeGreaterThan(SHEET.BOUNDARY);
    expect(relief.sites).toHaveLength(projects.length);
  });

  it("finds the massif: four roles at once", () => {
    expect(relief.peak.count).toBe(4);
  });

  it.each(sheets)(
    "keeps summit names clear of other names and summits (%s)",
    (_when, relief) => {
      const touch = (
        a: ReturnType<typeof labelBox>,
        b: ReturnType<typeof labelBox>
      ) => a.x0 < b.x1 && b.x0 < a.x1 && a.y0 < b.y1 && b.y0 < a.y1;
      relief.summits.forEach((a, i) => {
        relief.summits.forEach((b, j) => {
          if (i === j) return;
          expect(touch(labelBox(a), labelBox(b))).toBe(false);
          expect(touch(labelBox(a), markBox(b))).toBe(false);
        });
      });
    }
  );
});

describe("the ground", () => {
  it("peaks at each summit", () => {
    for (const s of relief.summits) {
      expect(heightAt(relief.summits, s.x, s.p)).toBeCloseTo(s.h, 0);
    }
  });

  it("traces closed contours for every level", () => {
    for (const level of levels(relief)) {
      const rings = contour(relief.summits, level);
      expect(rings.length).toBeGreaterThan(0);
      expect(rings.every((ring) => ring.closed)).toBe(true);
    }
  });
});

describe("readout", () => {
  it("names the month, the grid square and the roles running", () => {
    const x = SHEET.X0 + (2024 + 10 / 12 - 2022) * relief.yearW;
    expect(gridRef(relief, x, 100)).toBe("248 078");
    expect(readout(relief, x, 100)).toEqual({
      where: "NOV 2024 · GRID 248 078",
      what: "4 roles running",
    });
  });

  it("names a summit under the lens, with its height", () => {
    const zunta = relief.summits.find((s) => s.id === "zunta");
    if (!zunta) throw new Error("no Zunta");
    expect(readout(relief, zunta.x, zunta.p).what).toBe(
      "Zunta, 9 months and rising"
    );
  });

  it("says the sea is unsurveyed", () => {
    expect(readout(relief, SHEET.X1 - 1, 100).what).toBe("Not yet surveyed");
  });
});

describe("ringPath", () => {
  it("draws contours as smooth curves, not the marching-squares polygon", () => {
    const d = ringPath(contour(relief.summits, 4));
    expect(d).toMatch(/C/);
    expect(d).not.toMatch(/L/);
  });
});

describe("readoutPlacement", () => {
  it("moves to the side with no names under it", () => {
    const blocker = { x0: 600, x1: 760, y0: 0, y1: 560 };
    expect(readoutPlacement(500, 100, false, [blocker]).anchor).toBe("end");
    expect(readoutPlacement(500, 100, false).anchor).toBe("start");
  });

  it("rises or drops beside the lens when both sides are lettered at its centre", () => {
    const y = screenY(100);
    const left = { x0: 0, x1: 410, y0: y - 20, y1: y + 22 };
    const right = { x0: 590, x1: 1030, y0: y - 20, y1: y + 22 };
    const place = readoutPlacement(500, 100, false, [left, right]);
    expect(place.lines[0]).not.toBe(-4);
  });

  it("keeps the readout at the projects atlas's rest clear of every name", () => {
    const at = { x: (relief.coast + SHEET.X1) / 2, p: SHEET.BOUNDARY };
    const avoid = sheetBoxes(relief);
    const place = readoutPlacement(at.x, at.p, false, avoid);
    const y = screenY(at.p);
    const x0 = place.anchor === "start" ? at.x + place.x : at.x + place.x - 160;
    const box = {
      x0,
      x1: x0 + 160,
      y0: y + place.lines[0] - 12,
      y1: y + place.lines[1] + 4,
    };
    const hits = avoid.filter(
      (o) => o.x0 < box.x1 && box.x0 < o.x1 && o.y0 < box.y1 && box.y0 < o.y1
    );
    expect(hits).toHaveLength(0);
  });

  it("sits beside the lens on wide screens, on the side with room", () => {
    expect(readoutPlacement(200, 100, false)).toMatchObject({
      anchor: "start",
    });
    expect(readoutPlacement(900, 100, false)).toMatchObject({ anchor: "end" });
  });

  it("stays on the sheet under or over the lens on narrow screens", () => {
    for (let p = 0; p <= SHEET.P; p += 10) {
      const { lines } = readoutPlacement(500, p, true);
      for (const dy of lines) {
        const y = screenY(p) + dy;
        expect(y).toBeGreaterThan(12);
        expect(y + 6).toBeLessThanOrEqual(SHEET.H);
      }
    }
  });
});
