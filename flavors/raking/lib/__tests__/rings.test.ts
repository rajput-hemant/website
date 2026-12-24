import {
  barkRadius,
  grainOf,
  reachAt,
  ringAt,
  ringPath,
  ringsOf,
  sayRing,
} from "@/flavors/raking/lib/rings";
import { describe, expect, test } from "vitest";

import { education } from "@/content/fallback";

const roles = [
  { company: "Zunta", title: "Engineer", startYear: 2026 },
  { company: "Blai", title: "Lead", startYear: 2025, endYear: 2026 },
  { company: "Lightwork", title: "Lead", startYear: 2024, endYear: 2025 },
];

describe("the alcove post", () => {
  test("a ring for every year from the first named to this one", () => {
    const rings = ringsOf(education, roles, 2026);
    expect(rings[0]?.year).toBe(2018);
    expect(rings.at(-1)?.year).toBe(2026);
    expect(rings).toHaveLength(9);
  });

  test("marks what began and ended, and what ran through", () => {
    const rings = ringsOf(education, roles, 2026);
    const year = (y: number) => rings.find((r) => r.year === y);
    expect(year(2020)?.marks).toEqual([
      "Began the B.Tech, Computer Science and Engineering at GLA University",
      "Completed the Intermediate (CBSE) (75.8%)",
    ]);
    expect(year(2022)?.marks).toEqual([]);
    expect(year(2022)?.through).toEqual([
      "B.Tech, Computer Science and Engineering",
    ]);
    expect(year(2026)?.marks).toEqual([
      "Joined Zunta as Engineer",
      "Left Blai",
    ]);
    // A role still running is under way in a later year it did not begin in.
    const later = ringsOf([], roles, 2028);
    expect(later.at(-1)?.through).toEqual(["Zunta"]);
  });

  test("nothing named, no post; a single year, one ring", () => {
    expect(ringsOf([], [], 2026)).toEqual([]);
    const one = ringsOf(
      [],
      [{ company: "A", title: "B", startYear: 2026 }],
      2026
    );
    expect(one).toHaveLength(1);
    expect(sayRing(one, 0)).toBe("2026, ring 1 of 1: Joined A as B");
  });

  test("a record that runs past this year still ends on its last year", () => {
    const rings = ringsOf(
      [{ degree: "D", institution: "I", endYear: 2030 }],
      [],
      2026
    );
    expect(rings.at(-1)?.year).toBe(2030);
  });

  test("the grain is the same every time, and its rings nest", () => {
    const a = grainOf(9, "seed");
    expect(grainOf(9, "seed")).toEqual(a);
    expect(a.radii).toHaveLength(9);
    for (let i = 1; i < a.radii.length; i++)
      expect(a.radii[i] ?? 0).toBeGreaterThan(a.radii[i - 1] ?? 0);
    expect(a.radii.at(-1) ?? 0).toBeLessThan(barkRadius);
    expect(ringPath(a, 50)).toMatch(/^M.*Z$/);
  });

  test("a point reads the ring it falls in; past the bark is this year", () => {
    const g = grainOf(9, "seed");
    expect(ringAt(g, g.cx, g.cy)).toBe(0);
    const theta = 0;
    for (let i = 0; i < g.radii.length; i++) {
      const lo = i > 0 ? (g.radii[i - 1] ?? 0) : 0;
      const mid = (lo + (g.radii[i] ?? 0)) / 2;
      const r = reachAt(g, mid, theta);
      expect(ringAt(g, g.cx + r, g.cy)).toBe(i);
    }
    expect(ringAt(g, g.cx + 400, g.cy)).toBe(8);
    expect(ringAt(grainOf(0, "x"), 0, 0)).toBe(0);
  });

  test("says a quiet year and a year under way", () => {
    const rings = ringsOf(education, roles, 2026);
    const i2022 = rings.findIndex((r) => r.year === 2022);
    expect(sayRing(rings, i2022)).toBe(
      "2022, ring 5 of 9: B.Tech, Computer Science and Engineering under way"
    );
    const quiet = ringsOf(
      [{ degree: "D", institution: "I", endYear: 2020 }],
      [],
      2022
    );
    expect(sayRing(quiet, 1)).toBe(
      "2021, ring 2 of 3: a quiet year on the record"
    );
    expect(sayRing(quiet, 9)).toBe("");
  });
});
