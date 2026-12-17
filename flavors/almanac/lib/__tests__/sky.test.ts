import { describe, expect, test } from "vitest";

import {
  abbreviations,
  epoch,
  formatDec,
  formatRa,
  generateSky,
  speakCoordinates,
  statusOf,
  yearOf,
  type SkyProject,
} from "../sky";

const catalogue: SkyProject[] = [
  {
    slug: "orrery",
    name: "Orrery",
    stack: ["TypeScript", "WebGL", "Rust"],
    status: "active",
    year: 2024,
  },
  {
    slug: "ledger",
    name: "Ledger",
    stack: ["Go", "Postgres"],
    status: "maintained",
    year: "2021",
  },
  {
    slug: "tide",
    name: "Tide",
    stack: ["Swift"],
    status: "archived",
    year: 2019,
  },
];

const finite = (n: number) => Number.isFinite(n);

describe("generateSky", () => {
  test("is deterministic: the same catalogue gives the same sky", () => {
    const a = generateSky(catalogue);
    const b = generateSky(
      catalogue.map((p) => ({ ...p, stack: [...p.stack] }))
    );
    expect(JSON.stringify(a)).toBe(JSON.stringify(b));
  });

  test("one star per stack item, a tree of lines, unique designations", () => {
    const sky = generateSky(catalogue);
    expect(sky.constellations.map((c) => c.stars.length)).toEqual([3, 2, 1]);
    for (const c of sky.constellations) {
      expect(c.edges).toHaveLength(c.stars.length - 1);
      for (const [a, z] of c.edges) {
        expect(c.stars[a]).toBeDefined();
        expect(c.stars[z]).toBeDefined();
      }
    }
    expect(new Set(sky.constellations.map((c) => c.abbr)).size).toBe(3);
    expect(sky.constellations.map((c) => c.designation)).toEqual([
      "C 01",
      "C 02",
      "C 03",
    ]);
    expect(sky.span).toEqual({ from: 2019, to: 2024 });
  });

  test("right ascension follows the start year", () => {
    const sky = generateSky(catalogue);
    const ra = (slug: string) =>
      sky.constellations.find((c) => c.slug === slug)?.ra ?? NaN;
    // Centres drift a little with the figure, but the years keep their order.
    expect(ra("tide")).toBeLessThan(ra("ledger"));
    expect(ra("ledger")).toBeLessThan(ra("orrery"));
  });

  test("brightness follows status: active outshines archived", () => {
    const sky = generateSky(catalogue);
    const [active, , archived] = sky.constellations;
    expect(active?.mag).toBeLessThan(archived?.mag ?? 0);
  });

  test("the field is the same night for every catalogue, brightest first", () => {
    const a = generateSky(catalogue).field;
    const b = generateSky([]).field;
    expect(a).toBe(b);
    expect(a.length).toBeGreaterThan(1000);
    for (let i = 1; i < a.length; i++) {
      expect(a[i]?.mag ?? 0).toBeGreaterThanOrEqual(a[i - 1]?.mag ?? 0);
    }
  });

  test("survives odd data", () => {
    const odd: SkyProject[] = [
      { slug: "", name: "", stack: [], status: "mystery", year: "c. 2020" },
      {
        slug: "ünïcödé-星",
        name: "星図",
        stack: ["", "★"],
        status: "",
        year: NaN,
      },
      {
        slug: "dup",
        name: "Dup",
        stack: Array.from({ length: 40 }, (_, i) => `t${i}`),
        status: "wip",
        year: null,
      },
      { slug: "dup", name: "Dup", stack: ["a"], status: "wip", year: -5 },
    ];
    const sky = generateSky(odd);
    expect(sky.constellations).toHaveLength(4);
    const [empty, unicode, big] = sky.constellations;
    expect(empty?.stars).toHaveLength(1);
    expect(empty?.status).toBe("unknown");
    expect(empty?.name.length).toBeGreaterThan(0);
    expect(unicode?.stars).toHaveLength(2);
    expect(big?.stars).toHaveLength(40);
    for (const c of sky.constellations) {
      expect(
        [c.ra, c.dec, c.mag, c.centre.x, c.centre.y, c.centre.z].every(finite)
      ).toBe(true);
      for (const s of c.stars)
        expect([s.x, s.y, s.z, s.mag, s.ra, s.dec].every(finite)).toBe(true);
      expect(c.ra).toBeGreaterThanOrEqual(0);
      expect(c.ra).toBeLessThan(24);
    }
    expect(new Set(sky.constellations.map((c) => c.abbr)).size).toBe(4);
  });

  test("an empty catalogue is an empty sky with a field", () => {
    const sky = generateSky([]);
    expect(sky.constellations).toEqual([]);
    expect(sky.span).toBeNull();
    expect(sky.field.length).toBeGreaterThan(0);
  });
});

describe("helpers", () => {
  test("statusOf and yearOf read loosely", () => {
    expect(statusOf("active")).toBe("active");
    expect(statusOf(42)).toBe("unknown");
    expect(yearOf(2020)).toBe(2020);
    expect(yearOf("2018")).toBe(2018);
    expect(yearOf("soon")).toBeNull();
    expect(yearOf(undefined)).toBeNull();
  });

  test("abbreviations are unique capitals", () => {
    const abbrs = abbreviations(["Atlas", "Atlas", "atlas", "", "A"]);
    expect(new Set(abbrs).size).toBe(5);
    for (const a of abbrs) expect([...a]).toHaveLength(3);
  });

  test("coordinates format with a true minus and wrap", () => {
    expect(formatRa(24)).toBe("00h\u00a000m");
    expect(formatRa(-1)).toBe("23h\u00a000m");
    expect(formatDec(-12.5)).toBe("\u221212°\u00a030′");
    expect(formatDec(0)).toBe("+00°\u00a000′");
    // Rounds to zero: no minus zero, in print or in speech.
    expect(formatDec(-0.001)).toBe("+00°\u00a000′");
    expect(speakCoordinates(4.2, -32)).toContain("minus 32 degrees");
    expect(speakCoordinates(4.2, -0.2)).toContain("declination 0 degrees");
  });

  test("epoch is a decimal Julian year", () => {
    expect(epoch(new Date(Date.UTC(2026, 0, 1)))).toBe("J2026.00");
  });
});
