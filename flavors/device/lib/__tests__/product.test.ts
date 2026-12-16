import {
  designation,
  duration,
  levelsFor,
  programLabel,
  programsOf,
  revisionLetter,
  revisions,
  stepIndex,
} from "@/flavors/device/lib/product";
import { describe, expect, it } from "vitest";

import { experience, projects } from "@/content/fallback";

describe("device product vocabulary", () => {
  it("names the unit and its programs from the data", () => {
    expect(designation("AB")).toBe("AB 1");
    expect(programLabel(3)).toBe("P03");
    expect(programsOf(projects)).toHaveLength(projects.length);
  });

  it("wraps the dial like an endless encoder", () => {
    expect(stepIndex(0, -1, 9)).toBe(8);
    expect(stepIndex(8, 1, 9)).toBe(0);
    expect(stepIndex(0, 1, 0)).toBe(0);
  });

  it("keeps every fader level between 0 and 1", () => {
    const programs = programsOf(projects);
    for (const program of programs) {
      for (const level of levelsFor(program, programs)) {
        expect(level).toBeGreaterThanOrEqual(0);
        expect(level).toBeLessThanOrEqual(1);
      }
    }
    expect(levelsFor(undefined, programs)).toEqual([0, 0, 0]);
  });

  it("letters revisions from the oldest role", () => {
    expect(revisionLetter(0, 3)).toBe("C");
    expect(revisionLetter(2, 3)).toBe("A");
    expect(revisionLetter(0, 28)).toBe("AB");
    const today = new Date("2026-12-01");
    const { revisions: list } = revisions(experience, today);
    expect(list[0]?.letter).toBe(revisionLetter(0, experience.length));
    for (const revision of list) {
      expect(revision.from).toBeLessThanOrEqual(revision.to);
    }
  });

  it("counts a revision's months as the resume does, both ends included", () => {
    const role = experience[0];
    if (!role) return;
    const [only] = revisions(
      [{ ...role, startDate: "2025-09-01", endDate: "2026-05-01" }],
      new Date("2026-12-01")
    ).revisions;
    expect(only?.months).toBe(9);
  });

  it("prints tenures the way a datasheet does", () => {
    expect(duration(8)).toBe("8 mo");
    expect(duration(24)).toBe("2 yr");
    expect(duration(28)).toBe("2 yr 4 mo");
  });
});
