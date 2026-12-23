import {
  BLADE_STEPS,
  buildBuffers,
} from "@/flavors/herbarium/lib/specimen/buffers";
import {
  bladePoint,
  decodeGrowth,
  encodeGrowth,
  growSpecimen,
  growthParams,
  MAX_AGE,
  type GrowthInput,
} from "@/flavors/herbarium/lib/specimen/grow";
import { describe, expect, it } from "vitest";

const input = (patch: Partial<GrowthInput> = {}): GrowthInput => ({
  slug: "infinitunes",
  year: 2022,
  stack: ["Next.js", "React", "TypeScript", "Tailwind"],
  status: "maintained",
  ...patch,
});

describe("growth parameters", () => {
  it("count seasons from the project's year, inclusive, within 1 to 8", () => {
    expect(growthParams(input({ year: 2026 }), 2026).age).toBe(1);
    expect(growthParams(input({ year: 2022 }), 2026).age).toBe(5);
    expect(growthParams(input({ year: 2001 }), 2026).age).toBe(MAX_AGE);
    expect(growthParams(input({ year: null }), 2026).age).toBe(1);
    // A year ahead of the clock is never a negative age.
    expect(growthParams(input({ year: 2030 }), 2026).age).toBe(1);
  });

  it("survive data the CMS never promised: a bad year, an unknown status, a unicode slug", () => {
    const odd = growthParams(input({ year: Number.NaN }), 2026);
    expect(odd.age).toBe(1);
    const legacy = input();
    // A status an old document still carries, past the generated types.
    Reflect.set(legacy, "status", "deprecated");
    const params = growthParams(legacy, 2026);
    expect(params.phenology).toBe("leafing");
    expect(decodeGrowth(encodeGrowth(params))).toEqual(params);
    const unicode = growthParams(input({ slug: "पौधा-🌱" }), 2026);
    expect(decodeGrowth(encodeGrowth(unicode))).toEqual(unicode);
    const plant = growSpecimen(unicode);
    expect(plant.stems.every((s) => Number.isFinite(s.b.y))).toBe(true);
  });

  it("give the stem three nodes plus one per technology, within 4 to 11", () => {
    expect(growthParams(input({ stack: [] }), 2026).nodes).toBe(4);
    expect(growthParams(input(), 2026).nodes).toBe(7);
    const big = Array.from({ length: 20 }, (_, i) => `t${i}`);
    expect(growthParams(input({ stack: big }), 2026).nodes).toBe(11);
  });

  it("read the status as phenology, and keep seedlings unbranched", () => {
    const of = (status: GrowthInput["status"]) =>
      growthParams(input({ status }), 2026);
    expect(of("active").phenology).toBe("flowering");
    expect(of("maintained").phenology).toBe("leafing");
    expect(of("archived").phenology).toBe("seeding");
    expect(of("wip").phenology).toBe("seedling");
    expect(of("wip").orders).toBe(0);
    expect(growthParams(input({ year: 2025 }), 2026).orders).toBe(1);
    expect(growthParams(input({ year: 2020 }), 2026).orders).toBe(2);
  });

  it("take the habit and leaf from the slug alone", () => {
    const a = growthParams(input({ year: 2020 }), 2026);
    const b = growthParams(input({ year: 2024, stack: [] }), 2026);
    expect([a.seed, a.habit, a.leaf]).toEqual([b.seed, b.habit, b.leaf]);
    const habits = new Set(
      ["a", "b", "c", "d", "e", "f", "g", "h"].map(
        (slug) => growthParams(input({ slug }), 2026).habit
      )
    );
    expect(habits.size).toBeGreaterThan(1);
  });
});

describe("the board", () => {
  it("round-trips the parameters", () => {
    const statuses: GrowthInput["status"][] = [
      "active",
      "maintained",
      "archived",
      "wip",
    ];
    for (const status of statuses) {
      const params = growthParams(input({ status }), 2026);
      expect(decodeGrowth(encodeGrowth(params))).toEqual(params);
    }
  });

  it("refuses anything it did not write", () => {
    expect(decodeGrowth(null)).toBeNull();
    expect(decodeGrowth("")).toBeNull();
    expect(decodeGrowth("g2.abc.1.4.1.0.0.0")).toBeNull();
    expect(decodeGrowth("g1.abc.1.4.1.9.0.0")).toBeNull();
    expect(decodeGrowth("g1.abc.1.4.-1.0.0.0")).toBeNull();
    expect(decodeGrowth("g1.abc.1.4")).toBeNull();
  });
});

describe("the generator", () => {
  const params = growthParams(input({ year: 2020, status: "active" }), 2026);

  it("grows the same plant every time from the same parameters", () => {
    expect(growSpecimen(params)).toEqual(growSpecimen(params));
    const a = buildBuffers(growSpecimen(params));
    const b = buildBuffers(growSpecimen(params));
    expect(a.lines.position).toEqual(b.lines.position);
    expect(a.blades.index).toEqual(b.blades.index);
  });

  it("grows a different plant for a different slug", () => {
    const other = growthParams(
      input({ slug: "lipi", year: 2020, status: "active" }),
      2026
    );
    expect(growSpecimen(other).stems).not.toEqual(growSpecimen(params).stems);
  });

  it("times every part within the growth, and a taller plant for more seasons", () => {
    const plant = growSpecimen(params);
    for (const part of [...plant.stems, ...plant.blades]) {
      expect(part.t0).toBeGreaterThanOrEqual(0);
      expect(part.t1).toBeLessThanOrEqual(1 + 1e-9);
      expect(part.t1).toBeGreaterThan(part.t0);
    }
    const young = growSpecimen(growthParams(input({ year: 2025 }), 2026));
    const old = growSpecimen(growthParams(input({ year: 2019 }), 2026));
    expect(old.height).toBeGreaterThan(young.height);
  });

  it("flowers only when active, and caps the leaves", () => {
    const tones = (status: GrowthInput["status"]) =>
      new Set(
        growSpecimen(
          growthParams(input({ status, year: 2019 }), 2026)
        ).blades.map((b) => b.tone)
      );
    expect(tones("active").has("bloom")).toBe(true);
    expect(tones("maintained").has("bloom")).toBe(false);
    expect(tones("archived").has("dried")).toBe(true);
    const big = growSpecimen(
      growthParams(
        input({
          stack: Array.from({ length: 12 }, (_, i) => `${i}`),
          year: 2018,
        }),
        2026
      )
    );
    expect(big.blades.length).toBeLessThanOrEqual(64 + 12);
  });
});

describe("the scale bar", () => {
  it("measures a season the plant really grew, seedlings included", () => {
    for (const status of [
      "maintained",
      "wip",
    ] satisfies GrowthInput["status"][]) {
      const plant = growSpecimen(growthParams(input({ status }), 2026));
      const { age } = plant.params;
      expect(plant.season * age).toBeLessThan(plant.height);
      expect(plant.season * age).toBeGreaterThan(plant.height * 0.4);
    }
  });
});

describe("pressing", () => {
  it("lays every blade face up on the sheet, as a mounted specimen", () => {
    const statuses: GrowthInput["status"][] = [
      "active",
      "maintained",
      "archived",
      "wip",
    ];
    for (const slug of ["infinitunes", "lipi", "calculator", "shellai"]) {
      for (const status of statuses) {
        const plant = growSpecimen(growthParams(input({ slug, status }), 2026));
        for (const b of plant.blades) {
          const facing = Math.abs(b.dir.x * b.side.y - b.dir.y * b.side.x);
          expect(facing).toBeGreaterThan(0.6);
        }
      }
    }
  });
});

describe("the buffers", () => {
  it("give every vertex a position, origin, span and tone, and index inside the mesh", () => {
    const { lines, blades, tubes } = buildBuffers(
      growSpecimen(growthParams(input({ year: 2021 }), 2026))
    );
    for (const b of [lines, blades, tubes]) {
      expect(b.position.length).toBe(b.vertices * 3);
      expect(b.origin.length).toBe(b.vertices * 3);
      expect(b.span.length).toBe(b.vertices * 2);
      expect(b.tone.length).toBe(b.vertices);
      expect(b.position.every(Number.isFinite)).toBe(true);
    }
    expect(lines.vertices % 2).toBe(0);
    for (const m of [blades, tubes]) {
      expect(m.normal.length).toBe(m.vertices * 3);
      expect(m.index.length % 3).toBe(0);
      expect(Math.max(...m.index)).toBeLessThan(m.vertices);
    }
  });
});

describe("the blade's margin under the lens", () => {
  it("bends by small angles along its length, a curve and not a polygon", () => {
    const specimen = growSpecimen(growthParams(input(), 2026));
    let worst = 0;
    for (const blade of specimen.blades) {
      for (const edge of [-1, 1]) {
        const pts = Array.from({ length: BLADE_STEPS + 1 }, (_, i) =>
          bladePoint(blade, i / BLADE_STEPS, edge)
        );
        // The base and the tip are corners by nature; the sides are not.
        for (let i = 2; i < BLADE_STEPS - 1; i++) {
          const a = pts[i - 1];
          const b = pts[i];
          const c = pts[i + 1];
          if (!a || !b || !c) continue;
          const u = { x: b.x - a.x, y: b.y - a.y, z: b.z - a.z };
          const v = { x: c.x - b.x, y: c.y - b.y, z: c.z - b.z };
          const lu = Math.hypot(u.x, u.y, u.z);
          const lv = Math.hypot(v.x, v.y, v.z);
          if (lu < 1e-6 || lv < 1e-6) continue;
          const cos = (u.x * v.x + u.y * v.y + u.z * v.z) / (lu * lv);
          worst = Math.max(worst, Math.acos(Math.min(1, cos)));
        }
      }
    }
    expect(specimen.blades.length).toBeGreaterThan(0);
    expect(BLADE_STEPS).toBeGreaterThanOrEqual(24);
    // Under 20 degrees a step: no corner the lens can find.
    expect((worst * 180) / Math.PI).toBeLessThan(20);
  });
});
