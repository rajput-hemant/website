import { trace } from "@/flavors/ringdown/lib/harmonograph/figure";
import {
  forkFigure,
  forkIntervalText,
  forkRatioText,
  forksFor,
} from "@/flavors/ringdown/lib/harmonograph/forks";
import { describe, expect, it } from "vitest";

const groups = [
  { id: "languages", title: "Languages", count: 4 },
  { id: "frontend", title: "Frontend", count: 20 },
  { id: "backend", title: "Backend", count: 3 },
  { id: "databases", title: "Databases", count: 4 },
  { id: "tooling", title: "Tooling", count: 7 },
];

describe("the rack of tuning forks", () => {
  it("strikes every fork against the smallest group's", () => {
    const forks = forksFor(groups);
    expect(forks.map((f) => f.reference)).toEqual([
      false,
      false,
      true,
      false,
      false,
    ]);
    // Pitch goes inversely as the count: the reference to a fork is
    // count : least, folded into one octave and in lowest terms.
    expect(forks.map(forkRatioText)).toEqual([
      "4 : 3",
      "5 : 3",
      "1 : 1",
      "4 : 3",
      "7 : 6",
    ]);
    expect(forks.map((f) => f.octaves)).toEqual([0, 2, 0, 0, 1]);
    expect(forks.map(forkIntervalText)).toEqual([
      "4 : 3",
      "5 : 3, two octaves down",
      "in unison",
      "4 : 3",
      "7 : 6, one octave down",
    ]);
    for (const f of forks) {
      const [p, q] = f.ratio;
      expect(p / q).toBeGreaterThanOrEqual(1);
      expect(p / q).toBeLessThan(2);
    }
  });

  it("makes a longer fork for a larger group", () => {
    const forks = forksFor(groups);
    const byCount = [...forks].sort((a, b) => a.count - b.count);
    for (let i = 1; i < byCount.length; i++) {
      const a = byCount[i - 1];
      const b = byCount[i];
      if (a && b) expect(b.tine).toBeGreaterThanOrEqual(a.tine);
    }
    expect(Math.min(...forks.map((f) => f.tine))).toBeCloseTo(0.42, 5);
    expect(Math.max(...forks.map((f) => f.tine))).toBeCloseTo(1, 5);
  });

  it("copes with odd data", () => {
    expect(forksFor([])).toEqual([]);
    const one = forksFor([{ id: "a", title: "A", count: 0 }]);
    expect(one[0]?.count).toBe(1);
    expect(one[0]?.reference).toBe(true);
    expect(one[0]?.tine).toBe(1);
    const odd = forksFor([
      { id: "a", title: "A", count: Number.NaN },
      { id: "b", title: "B", count: 1000 },
    ]);
    expect(odd.map((f) => f.count)).toEqual([1, 1000]);
    const [p, q] = odd[1]?.ratio ?? [0, 1];
    expect(p / q).toBeLessThan(2);
  });

  it("draws a figure that stays on the card and is always the same", () => {
    const forks = forksFor(groups);
    forks.forEach((f, i) => {
      const a = trace(forkFigure(f, i));
      const b = trace(forkFigure(f, i));
      expect(a).toEqual(b);
      for (const v of a) expect(Math.abs(v)).toBeLessThanOrEqual(1.0001);
    });
  });
});
