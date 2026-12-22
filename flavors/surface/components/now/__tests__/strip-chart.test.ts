import { describe, expect, it } from "vitest";

import { changelog } from "@/content/fallback";
import type { Update } from "@/lib/data/types";

import { chartPens } from "../strip-chart";

const entry = (
  id: string,
  date: string,
  category: Update["category"]
): Update => ({
  id,
  date,
  text: id,
  category,
});

describe("chartPens", () => {
  it("draws one pen per category that has entries, with every entry once", () => {
    const { pens } = chartPens(changelog, new Date(2026, 11, 17));
    const categories = new Set(changelog.map((e) => e.category));
    expect(pens.map((pen) => pen.category).sort()).toEqual(
      [...categories].sort()
    );
    expect(pens.reduce((sum, pen) => sum + pen.marks.length, 0)).toBe(
      changelog.length
    );
  });

  it("runs the paper from the first entry's month to today", () => {
    const { pens, from, to, years } = chartPens(
      [entry("a", "2024-01-01", "work"), entry("b", "2026-06-15", "site")],
      new Date(2026, 11, 31)
    );
    expect(from).toBe(2024);
    expect(to).toBe(2026);
    expect(years.map((y) => y.year)).toEqual([2025, 2026]);
    const all = pens.flatMap((pen) => pen.marks.map((mark) => mark.at));
    expect(Math.min(...all)).toBe(0);
    for (const at of all) expect(at).toBeLessThanOrEqual(1);
    for (const { x } of years) {
      expect(x).toBeGreaterThan(0);
      expect(x).toBeLessThan(1);
    }
  });

  it("draws nothing with no entries", () => {
    expect(chartPens([], new Date(2026, 0, 1)).pens).toEqual([]);
  });
});
