import { describe, expect, it } from "vitest";

import { facingLight, linearRgb } from "../light";

describe("scene light", () => {
  it("reads hex as linear RGB", () => {
    expect(linearRgb("#cdccc4")[0]).toBeCloseTo(0.6105, 3);
    expect(linearRgb("#000000")).toEqual([0, 0, 0]);
  });

  it("lights a facing surface cooler by night than by day", () => {
    const night = facingLight("dark");
    expect(night[2]).toBeGreaterThan(night[0]);
    const day = facingLight("light");
    expect(day[0]).toBeGreaterThan(night[0]);
  });
});
