import {
  impose,
  imposeCss,
  pageCount,
  printerSpreads,
} from "@/flavors/press/lib/imposition";
import { describe, expect, it } from "vitest";

describe("imposition", () => {
  it("rounds a signature up to whole sheets of four", () => {
    expect(pageCount(9)).toBe(12);
    expect(pageCount(8)).toBe(8);
    expect(pageCount(1)).toBe(4);
    expect(pageCount(0)).toBe(4);
  });

  it("pairs pages that face each other once folded", () => {
    const spreads = printerSpreads(12);
    expect(spreads).toEqual([
      [12, 1],
      [2, 11],
      [10, 3],
      [4, 9],
      [8, 5],
      [6, 7],
    ]);
    for (const [a, b] of spreads) expect(a + b).toBe(13);
  });

  it("places every page once on a four-up sheet, every other row turned", () => {
    const cells = impose(12, 4);
    expect(cells.map((c) => c.page)).toEqual([
      1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12,
    ]);
    const taken = new Set(cells.map((c) => `${c.row}:${c.col}`));
    expect(taken.size).toBe(12);
    // Row 1 reads 12 1 2 11; row 2 is turned, so it reads 9 4 3 10.
    const row = (r: number) =>
      cells
        .filter((c) => c.row === r)
        .sort((a, b) => a.col - b.col)
        .map((c) => c.page);
    expect(row(1)).toEqual([12, 1, 2, 11]);
    expect(row(2)).toEqual([9, 4, 3, 10]);
    expect(cells.filter((c) => c.inverted).every((c) => c.row === 2)).toBe(
      true
    );
  });

  it("lays a two-up sheet one spread to a row", () => {
    const cells = impose(4, 2);
    expect(cells).toEqual([
      { page: 1, row: 1, col: 2, inverted: false },
      { page: 2, row: 2, col: 2, inverted: true },
      { page: 3, row: 2, col: 1, inverted: true },
      { page: 4, row: 1, col: 1, inverted: false },
    ]);
  });

  it("writes one rule per page with its cell", () => {
    const css = imposeCss(impose(4, 2), "#sheet", "m");
    expect(css).toContain(
      '#sheet > li:nth-child(2), #sheet-pages > [data-page="2"] { --m-row: 2; --m-col: 2; --m-inv: 1; }'
    );
    expect(css.split("\n")).toHaveLength(4);
  });
});
