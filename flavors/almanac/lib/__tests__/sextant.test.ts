import {
  arcSpan,
  LIMB_HALF,
  limbAngle,
  nearestSight,
  reading,
  readingText,
  sightsFor,
  yearMarks,
} from "@/flavors/almanac/lib/sextant";
import { describe, expect, it } from "vitest";

import { education, experience, projects } from "@/content/fallback";

const featured = projects.filter((p) => p.featured);
const sights = sightsFor({ experience, education, projects: featured });

describe("the abstract's sextant", () => {
  it("takes every dated line of the sheet as a sight, earliest first", () => {
    expect(sights).toHaveLength(
      experience.length +
        education.length +
        featured.filter((p) => p.year !== null).length
    );
    for (let i = 1; i < sights.length; i++) {
      expect(sights[i]?.when ?? 0).toBeGreaterThanOrEqual(
        sights[i - 1]?.when ?? 0
      );
    }
    expect(sights[0]).toMatchObject({
      kind: "school",
      date: "2018",
      title: "Matriculation",
    });
    const fastlane = sights.find((s) => s.id === "role:fastlane");
    expect(fastlane).toMatchObject({
      date: "Jun 2024",
      title: "FastLane",
      detail: "Lead Frontend Engineer",
    });
  });

  it("spans the limb from the first year to today", () => {
    const span = arcSpan(sights, 2026.98);
    expect(span).toEqual({ from: 2018, to: 2026.98 });
    expect(limbAngle(2018, span)).toBe(-LIMB_HALF);
    expect(limbAngle(2026.98, span)).toBe(LIMB_HALF);
    expect(limbAngle(1990, span)).toBe(-LIMB_HALF);
    expect(yearMarks(span)).toEqual([
      2018, 2019, 2020, 2021, 2022, 2023, 2024, 2025, 2026,
    ]);
    expect(arcSpan([], 2026.5)).toEqual({ from: 2026, to: 2027 });
  });

  it("reads the arc double, as a sextant does", () => {
    expect(reading(-LIMB_HALF)).toBe(0);
    expect(reading(LIMB_HALF)).toBe(120);
    expect(readingText(87.5)).toBe("87\u00b0 30\u2032");
    expect(readingText(0)).toBe("0\u00b0 00\u2032");
  });

  it("finds the sight nearest the arm", () => {
    const span = arcSpan(sights, 2026.98);
    expect(nearestSight(sights, span, -LIMB_HALF)).toBe(0);
    expect(nearestSight(sights, span, LIMB_HALF)).toBe(sights.length - 1);
    expect(nearestSight([], span, 0)).toBe(-1);
  });
});
