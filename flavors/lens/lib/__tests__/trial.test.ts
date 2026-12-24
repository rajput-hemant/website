import { describe, expect, it } from "vitest";

import { chartRows, rowSize, trialLenses } from "../trial";

describe("chartRows", () => {
  it("sets one, two, three, four, then five to a line", () => {
    const items = Array.from({ length: 20 }, (_, i) => `s${i}`);
    expect(chartRows(items).map((r) => r.length)).toEqual([1, 2, 3, 4, 5, 5]);
    expect(chartRows(items).flat()).toEqual(items);
  });

  it("keeps a short group short", () => {
    expect(chartRows(["a", "b"])).toEqual([["a"], ["b"]]);
    expect(chartRows([])).toEqual([]);
  });
});

describe("trialLenses", () => {
  it("is one lens a group, as strong as the group is long, empty groups left out", () => {
    const lenses = trialLenses([
      { id: "a", title: "A", items: ["x", "y", "z"] },
      { id: "b", title: "B", items: [] },
    ]);
    expect(lenses).toEqual([
      { id: "a", title: "A", rows: [["x"], ["y", "z"]], power: 3 },
    ]);
  });
});

describe("rowSize", () => {
  it("falls line by line and never under body size", () => {
    expect(rowSize(0)).toBe(3);
    expect(rowSize(1)).toBeLessThan(rowSize(0));
    expect(rowSize(12)).toBe(0.9375);
  });
});
