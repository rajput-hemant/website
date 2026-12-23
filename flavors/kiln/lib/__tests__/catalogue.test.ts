import { describe, expect, it } from "vitest";

import { experience } from "@/content/fallback/experience";
import { projects } from "@/content/fallback/projects";
import type { Project } from "@/lib/data/types";

import {
  catalogue,
  CATALOGUE_YEAR,
  catalogueNo,
  catalogueYear,
  dimensions,
  finishesIn,
  kilnLog,
  piece,
  recipe,
  thrown,
} from "../catalogue";

const NOW = 2026;

const base = projects[0];

const project = (patch: Partial<Project>): Project => {
  if (!base) throw new Error("the fallback content has no projects");
  return { ...base, ...patch };
};

describe("the recipe", () => {
  it("sets the stack as parts per hundred, the first weighing most", () => {
    for (let n = 1; n <= 14; n++) {
      const lines = recipe(
        Array.from({ length: n }, (_, i) => `material ${i}`)
      );
      expect(lines).toHaveLength(n);
      expect(lines.reduce((sum, line) => sum + line.parts, 0)).toBe(100);
      for (let i = 1; i < lines.length; i++) {
        expect(lines[i - 1]?.parts ?? 0).toBeGreaterThanOrEqual(
          lines[i]?.parts ?? 0
        );
      }
    }
  });

  it("drops blanks, repeats and anything that is not a word", () => {
    expect(
      recipe(["React", "react", " ", "", 4, null, "Go"]).map((l) => l.material)
    ).toEqual(["React", "Go"]);
    expect(recipe([])).toEqual([]);
    expect(recipe(undefined)).toEqual([]);
    expect(recipe("React")).toEqual([]);
  });
});

describe("a catalogue piece", () => {
  it("numbers, measures and describes every fallback project", () => {
    const pieces = catalogue(projects, NOW);
    expect(pieces.map((p) => p.n)).toEqual(projects.map((_, i) => i + 1));
    for (const p of pieces) {
      expect(p.height).toBeGreaterThan(0);
      expect(p.diameter).toBeGreaterThan(0);
      expect(p.capacity).toBeGreaterThanOrEqual(10);
      expect(dimensions(p)).toMatch(/^H \d+ mm, Ø \d+ mm$/);
    }
    expect(finishesIn(pieces).length).toBeGreaterThan(0);
  });

  it("survives a project with nothing in it", () => {
    const p = piece(
      project({ slug: "ø-空", stack: [], year: null, status: "active" }),
      3,
      NOW
    );
    expect(p.recipe).toEqual([]);
    expect(thrown(p)).toBe("Undated");
    expect(catalogueNo(p.n)).toBe("No. 03");
    expect(p.board.startsWith("k1|x|0|active|2026|")).toBe(true);
  });

  it("is the same piece on every render", () => {
    const one = project({ slug: "steady" });
    expect(piece(one, 1, NOW)).toEqual(piece(one, 1, NOW));
  });
});

describe("the kiln log", () => {
  it("lists firings newest first and numbers them from the oldest", () => {
    const log = kilnLog(experience, new Date("2026-06-01"));
    expect(log).toHaveLength(experience.length);
    expect(log[0]?.n).toBe(experience.length);
    expect(log.at(-1)?.n).toBe(1);
    for (const firing of log)
      expect(firing.end).toBeGreaterThanOrEqual(firing.start);
    expect(kilnLog([], new Date("2026-06-01"))).toEqual([]);
  });
});

describe("catalogueYear", () => {
  it("is the latest dated piece, never the clock", () => {
    expect(
      catalogueYear([{ year: 2022 }, { year: null }, { year: 2025 }])
    ).toBe(2025);
    expect(catalogueYear(projects)).toBe(
      Math.max(...projects.flatMap((p) => (p.year === null ? [] : [p.year])))
    );
  });

  it("falls back to a fixed year when nothing is dated", () => {
    expect(catalogueYear([{ year: null }])).toBe(CATALOGUE_YEAR);
    expect(catalogueYear([])).toBe(CATALOGUE_YEAR);
  });
});
