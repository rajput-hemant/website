import { describe, expect, it } from "vitest";

import { takeAt, takeStarts } from "../tape-head";

describe("the tape head", () => {
  it("starts each take where the ones before it end", () => {
    expect(takeStarts([4, 11, 6])).toEqual([0, 4, 15]);
    expect(takeStarts([])).toEqual([]);
  });

  it("finds the take under the head, the last one at the end", () => {
    const starts = takeStarts([4, 11]);
    expect(takeAt(starts, 0)).toBe(0);
    expect(takeAt(starts, 3.99)).toBe(0);
    expect(takeAt(starts, 4)).toBe(1);
    expect(takeAt(starts, 15)).toBe(1);
    expect(takeAt([], 2)).toBe(0);
  });
});
