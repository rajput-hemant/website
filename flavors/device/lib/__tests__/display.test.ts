import {
  COLS,
  hash,
  renderDisplay,
  ROWS,
  signature,
  stripCells,
} from "@/flavors/device/lib/display";
import { describe, expect, it } from "vitest";

describe("device display", () => {
  it("lights the same dots for the same program", () => {
    const a = renderDisplay({ index: 2, count: 9, seed: "lipi" });
    const b = renderDisplay({ index: 2, count: 9, seed: "lipi" });
    expect(a).toEqual(b);
    expect(a).toHaveLength(COLS * ROWS);
  });

  it("draws a different signature per slug, within the bar range", () => {
    expect(hash("lipi")).not.toBe(hash("calculator"));
    expect(signature("lipi")).not.toEqual(signature("calculator"));
    for (const bar of signature("lipi")) {
      expect(bar).toBeGreaterThanOrEqual(1);
      expect(bar).toBeLessThanOrEqual(8);
    }
  });

  it("marks only the selected program in signal", () => {
    const dots = renderDisplay({ index: 3, count: 9, seed: "x" });
    expect(dots.includes(3)).toBe(true);
    const none = renderDisplay({ index: null, count: 9, seed: "" });
    expect(none.includes(3)).toBe(false);
  });

  it("fits one strip cell per program inside the matrix", () => {
    const cells = stripCells(12);
    expect(cells).toHaveLength(12);
    const last = cells.at(-1);
    expect(last && last.x + last.w).toBeLessThanOrEqual(COLS);
  });
});
