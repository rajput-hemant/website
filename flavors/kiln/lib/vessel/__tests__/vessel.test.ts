import { describe, expect, it } from "vitest";

import {
  decodeVessel,
  edgeAt,
  encodeVessel,
  readSource,
  vesselParams,
  type VesselSource,
} from "../form";
import { glazes } from "../glaze";
import { latheBuffers, LUMP } from "../lathe";
import { drawPlate, glazeTone, plateOfBoard, stageSpan } from "../plate";
import { radiusAt, throwSection } from "../profile";
import { hash } from "../random";

const NOW = 2026;

const throwOf = (source: VesselSource) => vesselParams(readSource(source, NOW));

const allFinite = (values: ArrayLike<number>) => {
  for (let i = 0; i < values.length; i++) {
    if (!Number.isFinite(values[i])) return false;
  }
  return true;
};

const odd: VesselSource[] = [
  { slug: "empty-stack", year: 2020, stack: [], status: "active" },
  { slug: "zero-duration", year: NOW, stack: ["a"], status: "wip" },
  { slug: "unknown-status", year: 2019, stack: ["a", "b"], status: "retired" },
  { slug: "word-year", year: "abc", stack: ["a"], status: "archived" },
  { slug: "far-future", year: 9999, stack: ["a"], status: "maintained" },
  { slug: "ancient", year: 12, stack: ["a"], status: "maintained" },
  { slug: "数字花瓶-é", year: 2021, stack: ["x"], status: "active" },
  { slug: "", year: null, stack: null, status: null },
  { slug: "   ", year: Number.NaN, stack: "not a list", status: 4 },
  {
    slug: "long-stack",
    year: "2018",
    stack: Array.from({ length: 40 }, (_, i) => `tool ${i}`),
    status: "active",
  },
  {
    slug: "dupes",
    year: 2022,
    stack: ["A", "a", " a ", "", 7],
    status: "active",
  },
  {},
];

describe("reading the source", () => {
  it("normalises odd data into an input the generator can throw", () => {
    expect(
      readSource({ slug: "", year: "abc", stack: null, status: "?" }, NOW)
    ).toEqual({
      slug: "vessel",
      year: null,
      parts: 0,
      status: "unknown",
      now: NOW,
    });
    expect(readSource({ slug: "a", year: "2019" }, NOW).year).toBe(2019);
    expect(readSource({ slug: "a", year: 9999 }, NOW).year).toBeNull();
    expect(
      readSource({ slug: "a", stack: ["A", "a", " a ", ""] }, NOW).parts
    ).toBe(1);
    expect(
      readSource(
        { slug: "a", stack: Array.from({ length: 40 }, (_, i) => `${i}`) },
        NOW
      ).parts
    ).toBe(12);
  });

  it("hashes the same slug the same way whatever its unicode form", () => {
    expect(hash("café")).toBe(hash("café"));
    expect(hash("a")).not.toBe(hash("b"));
  });
});

describe("the generator", () => {
  it("throws the same pot for the same project, every time", () => {
    const source = {
      slug: "harbour-log",
      year: 2021,
      stack: ["a", "b", "c"],
      status: "active",
    };
    expect(throwOf(source)).toEqual(throwOf(source));
    expect(throwSection(throwOf(source))).toEqual(
      throwSection(throwOf(source))
    );
    expect(drawPlate(throwOf(source))).toEqual(drawPlate(throwOf(source)));
  });

  it("throws different pots for different projects", () => {
    const families = new Set<string>();
    const glazeIds = new Set<string>();
    for (let i = 0; i < 40; i++) {
      const stack = Array.from({ length: i % 9 }, (_, k) => `tool ${k}`);
      const params = throwOf({
        slug: `project-${i}`,
        year: 2015 + (i % 10),
        stack,
        status: "active",
      });
      families.add(params.family);
      glazeIds.add(params.glaze);
    }
    expect(families.size).toBeGreaterThanOrEqual(6);
    expect(glazeIds.size).toBeGreaterThanOrEqual(2);
  });

  it("chooses the glaze from the project's status", () => {
    for (let i = 0; i < 20; i++) {
      const raw = throwOf({ slug: `p${i}`, year: 2020, status: "wip" });
      expect(raw.finish).toBe("raw");
      expect(
        throwOf({ slug: `p${i}`, year: 2020, status: "archived" }).finish
      ).toBe("crackle");
      expect(glazes[raw.glaze]).toBeDefined();
    }
  });

  it.each(odd.map((source, i) => ({ i, source })))(
    "throws a whole, finite pot from odd data ($i)",
    ({ source }) => {
      const params = throwOf(source);
      expect(params.height).toBeGreaterThan(40);
      expect(params.height).toBeLessThan(420);
      expect(params.radius).toBeGreaterThan(10);
      const section = throwSection(params);
      expect(section.points.length).toBeGreaterThan(20);
      for (const p of section.points) {
        expect(Number.isFinite(p.r) && Number.isFinite(p.y)).toBe(true);
        expect(p.r).toBeGreaterThanOrEqual(0);
      }
      expect(section.capacity).toBeGreaterThan(0);
      expect(Number.isFinite(edgeAt(params, 1.2))).toBe(true);
      const plate = drawPlate(params);
      expect(plate.body).not.toMatch(/NaN|Infinity/);
      expect(plate.glazed).not.toMatch(/NaN|Infinity/);
      expect(stageSpan(section)).toBeGreaterThanOrEqual(210);
    }
  );

  it("keeps the wall inside the outside and the foot on the shelf", () => {
    const section = throwSection(
      throwOf({ slug: "jar", year: 2022, stack: ["a", "b"], status: "active" })
    );
    expect(Math.min(...section.points.map((p) => p.y))).toBeCloseTo(0, 5);
    expect(radiusAt(section, section.height / 2)).toBeLessThanOrEqual(
      section.radius + 1e-6
    );
  });
});

describe("the plate's mouth", () => {
  const params = (glaze: "tenmoku") => ({
    ...throwOf({
      slug: "jar",
      year: 2022,
      stack: ["a", "b"],
      status: "active",
    }),
    glaze,
  });

  it("is a broad lip in the rim's own colour, not a dark ellipse", () => {
    const plate = drawPlate(params("tenmoku"));
    expect(plate.mouth.lip.rx).toBeGreaterThan(plate.mouth.rx);
    expect(plate.colors.rim).toBe(plate.bands.at(-1)?.color);
    // The far wall seen over the lip starts in the lip's thin glaze.
    const top = plate.inside[0]?.color ?? "";
    const thick = plate.hollow[0]?.color ?? "";
    expect(top).not.toBe(thick);
    expect(plate.inside).toHaveLength(3);
  });

  it("keeps the cut's hollow in the thick glaze, darker than the mouth", () => {
    const plate = drawPlate(params("tenmoku"));
    const lum = (hex: string) =>
      [1, 3, 5].reduce((sum, i) => sum + parseInt(hex.slice(i, i + 2), 16), 0);
    expect(lum(plate.hollow[0]?.color ?? "#000000")).toBeLessThan(
      lum(plate.inside[0]?.color ?? "#000000")
    );
    expect(glazeTone(params("tenmoku"), 0.1)).toBe(plate.colors.lip);
  });
});

describe("the board", () => {
  it("round-trips through data-scene-board, unicode slugs included", () => {
    for (const source of odd) {
      const input = readSource(source, NOW);
      expect(decodeVessel(encodeVessel(input))).toEqual(input);
    }
  });

  it("rejects anything that is not a board", () => {
    expect(decodeVessel(null)).toBeNull();
    expect(decodeVessel("")).toBeNull();
    expect(decodeVessel("h1|2020|2|active|2026|x")).toBeNull();
    expect(decodeVessel("k1|2020|2|active|2026|%E0%A4%A")).toBeNull();
    expect(plateOfBoard("nonsense")).toBeNull();
  });
});

describe("the lathe", () => {
  it("builds finite, indexed buffers with a lump for every vertex", () => {
    const section = throwSection(
      throwOf({
        slug: "bottle",
        year: 2021,
        stack: ["a"],
        status: "maintained",
      })
    );
    const b = latheBuffers(section, 48);
    const vertices = b.position.length / 3;
    expect(b.target.length).toBe(vertices * 4);
    expect(b.lump.length).toBe(vertices * 4);
    expect(b.glaze.length).toBe(vertices * 4);
    expect(b.phi.length).toBe(vertices);
    expect(b.index.length % 3).toBe(0);
    for (let i = 0; i < b.index.length; i++)
      expect(b.index[i]).toBeLessThan(vertices);
    expect(
      allFinite(b.position) && allFinite(b.target) && allFinite(b.lump)
    ).toBe(true);
    for (let i = 0; i < vertices; i++) {
      expect(b.lump[i * 4] ?? 0).toBeLessThanOrEqual(LUMP.radius + 1e-3);
      expect(b.lump[i * 4 + 1] ?? 0).toBeLessThanOrEqual(LUMP.height + 1e-3);
    }
  });
});
