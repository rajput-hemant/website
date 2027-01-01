import { describe, expect, it } from "vitest";

import type { StoneShape } from "../garden/drawing";
import { stonesBox } from "../garden/stones-box";

const stone = (outline: string): StoneShape => ({
  index: 0,
  outline,
  foot: "",
  cast: "",
  lit: [],
});

describe("stonesBox", () => {
  it("bounds every outline, a unit to spare", () => {
    expect(
      stonesBox([
        stone("M10.2 20L30 25.5L12 40Z"),
        stone("M-5 50L60 70.1L1 55Z"),
      ])
    ).toEqual({ x: -6, y: 19, width: 67, height: 53 });
  });

  it("is empty without stones", () => {
    expect(stonesBox([])).toEqual({ x: 0, y: 0, width: 0, height: 0 });
  });
});
