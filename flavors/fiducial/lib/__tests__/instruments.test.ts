import {
  baseLine,
  caloGrid,
  litRanks,
  pulseAt,
  pulseHeights,
  pulsePath,
  showerOrder,
  wordsIn,
} from "@/flavors/fiducial/lib/instruments";
import { describe, expect, test } from "vitest";

const scope = { width: 600, height: 150, base: 126, reach: 100 };

describe("the scintillator", () => {
  test("counts words, not punctuation", () => {
    expect(
      wordsIn("Working on Payments V2 at Zunta, across the frontend.")
    ).toBe(9);
    expect(wordsIn("  one  -  two ")).toBe(2);
    expect(wordsIn("")).toBe(0);
  });

  test("the longest note reaches the top, a short one never below a fifth", () => {
    expect(pulseHeights([10, 20, 1])).toEqual([0.5, 1, 0.2]);
    expect(pulseHeights([])).toEqual([]);
    expect(pulseHeights([0])).toEqual([0.2]);
  });

  test("pulses are spread inside the margins, a single one centred", () => {
    expect(pulseAt(0, 1, scope)).toBe(300);
    expect(pulseAt(0, 3, scope)).toBeCloseTo(72);
    expect(pulseAt(2, 3, scope)).toBeCloseTo(528);
  });

  test("a pulse rises to its height and falls back to the base line", () => {
    const d = pulsePath(300, 1, scope);
    expect(d.startsWith("M290 126")).toBe(true);
    expect(d).toContain("L300 26");
    expect(d.endsWith(" 126")).toBe(true);
    const ys = [...d.matchAll(/[ML][\d.]+ ([\d.]+)/g)].map((m) => Number(m[1]));
    expect(Math.min(...ys)).toBe(26);
    expect(baseLine(scope)).toBe("M0 126 H600");
  });
});

describe("the calorimeter", () => {
  test("five across, rows for the largest group, two to six", () => {
    expect(caloGrid([4, 20, 3])).toEqual({ cols: 5, rows: 4 });
    expect(caloGrid([1])).toEqual({ cols: 5, rows: 2 });
    expect(caloGrid([30])).toEqual({ cols: 5, rows: 6 });
  });

  test("past thirty the grid widens, so no skill goes unlit", () => {
    for (const top of [31, 45, 90]) {
      const { cols, rows } = caloGrid([top]);
      expect(rows).toBeLessThanOrEqual(6);
      expect(litRanks(top, cols, rows).filter((r) => r >= 0)).toHaveLength(top);
    }
  });

  test("the shower lights the core first, every cell once", () => {
    const order = showerOrder(5, 4);
    expect(order).toHaveLength(20);
    expect(new Set(order).size).toBe(20);
    // The two middle cells of a 5 by 4 grid are rows 1 and 2, column 2.
    expect(order.slice(0, 2).sort((a, b) => a - b)).toEqual([7, 12]);
    // A corner comes last.
    expect([0, 4, 15, 19]).toContain(order.at(-1));
  });

  test("a layer lights as many cells as its group lists, capped by the grid", () => {
    const lit = (n: number) => litRanks(n, 5, 4).filter((r) => r >= 0).length;
    expect(lit(0)).toBe(0);
    expect(lit(7)).toBe(7);
    expect(lit(40)).toBe(20);
    expect(Math.max(...litRanks(7, 5, 4))).toBe(6);
  });
});
