import { describe, expect, it } from "vitest";

import {
  cutDepth,
  cutReading,
  cutWidth,
  sectionPath,
  writeCutFace,
} from "../cut";
import { readSource, vesselParams } from "../form";
import { throwSection } from "../profile";

const section = throwSection(
  vesselParams(
    readSource(
      {
        slug: "test-pot",
        year: 2022,
        stack: ["a", "b", "c"],
        status: "active",
      },
      2026
    )
  )
);

describe("cutDepth", () => {
  it("starts outside the pot and ends on the axis, clamped", () => {
    expect(cutDepth(section, 0)).toBeGreaterThan(section.radius);
    expect(cutDepth(section, 1)).toBe(0);
    expect(cutDepth(section, -3)).toBe(cutDepth(section, 0));
    expect(cutDepth(section, 9)).toBe(0);
  });
});

describe("cutWidth", () => {
  it("is the chord's half-width, zero outside the radius", () => {
    expect(cutWidth(5, 3)).toBe(4);
    expect(cutWidth(5, 0)).toBe(5);
    expect(cutWidth(5, 6)).toBe(0);
  });
});

describe("writeCutFace", () => {
  const n = section.points.length;
  const out = new Float32Array(6 * n);

  it("lays the section on the plane, mirrored, at the cut's depth", () => {
    writeCutFace(section, 0, out);
    for (let i = 0; i < n; i++) {
      const p = section.points[i];
      expect(out[i * 3]).toBeCloseTo(p?.r ?? Number.NaN, 4);
      expect(out[(n + i) * 3]).toBeCloseTo(-(p?.r ?? Number.NaN), 4);
      expect(out[i * 3 + 2]).toBe(0);
    }
  });

  it("writes nothing but finite numbers for any depth, and collapses outside", () => {
    writeCutFace(section, cutDepth(section, 0), out);
    expect(
      out.every(
        (v, i) =>
          Number.isFinite(v) && (i % 3 !== 0 || v === 0 || Object.is(v, -0))
      )
    ).toBe(true);
  });
});

describe("cutReading", () => {
  it("rounds to a tenth of a mm and measures the depth inside", () => {
    const reading = cutReading(section, 7.234);
    expect(reading.wall).toBe(7.2);
    expect(reading.depth).toBe(Math.round(section.height - section.floor));
    expect(reading.base).toBeGreaterThan(0);
    expect(reading.lip).toBeGreaterThan(0);
  });
});

describe("sectionPath", () => {
  it("is one closed path through every point", () => {
    const d = sectionPath(section, 0.9);
    expect(d.startsWith("M ")).toBe(true);
    expect(d.endsWith(" Z")).toBe(true);
    expect(d.split(" L ")).toHaveLength(section.points.length);
  });
});
