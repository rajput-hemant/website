import { describe, expect, it } from "vitest";

import { packSheet, SHEET_COLS, spanFor, tailSpan } from "../make-ready";

const widths = (rows: ReturnType<typeof packSheet>) =>
  rows.map((row) => row.map((p) => p.span));

describe("packSheet", () => {
  it("sizes a drawdown by its ink count", () => {
    expect(spanFor(3)).toBe(2);
    expect(spanFor(7)).toBe(3);
    expect(spanFor(20)).toBe(6);
  });

  it("fills the gap a long group leaves with the short groups after it", () => {
    // Languages 4, Frontend 20, Backend 3, Databases 4, Tooling 7.
    const rows = packSheet([4, 20, 3, 4, 7]);
    expect(rows.map((row) => row.map((p) => p.index))).toEqual([
      [0, 2, 3],
      [1],
      [4],
    ]);
    expect(widths(rows)).toEqual([[2, 2, 2], [6], [3]]);
    expect(tailSpan(rows)).toBe(3);
  });

  it("never leaves a row short but the last, which keeps room for the tins", () => {
    for (const counts of [[1], [5, 5, 5, 5], [7, 2, 9, 1, 30], [12, 3, 6]]) {
      const rows = packSheet(counts);
      rows.slice(0, -1).forEach((row) => {
        expect(row.reduce((s, p) => s + p.span, 0)).toBe(SHEET_COLS);
      });
      const last = rows.at(-1) ?? [];
      const used = last.reduce((s, p) => s + p.span, 0);
      expect(used + (used < SHEET_COLS ? tailSpan(rows) : 0)).toBe(
        used < SHEET_COLS ? SHEET_COLS : used
      );
      expect(
        rows
          .flat()
          .map((p) => p.index)
          .sort((a, b) => a - b)
      ).toEqual(counts.map((_, i) => i));
    }
  });

  it("gives a lone leftover column to the row's last drawdown", () => {
    // 3 + 2 leaves one column: too narrow for the tins, so the 2 widens.
    expect(widths(packSheet([7, 3]))).toEqual([[3, 3]]);
  });
});
