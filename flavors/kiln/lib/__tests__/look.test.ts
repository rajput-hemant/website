import { describe, expect, it } from "vitest";

import { MAX_LIFT, MIN_LIFT, shelfView } from "../look";

describe("shelfView", () => {
  it("is the catalogue's own shelf when level", () => {
    const view = shelfView(0);
    expect(view.depth).toBeCloseTo(1, 9);
    expect(view.edge).toBeCloseTo(1, 9);
  });

  it("reads deeper and thinner as the eye rises over the pot", () => {
    const half = shelfView(MAX_LIFT / 2);
    const full = shelfView(MAX_LIFT);
    expect(half.depth).toBeGreaterThan(1);
    expect(full.depth).toBeGreaterThan(half.depth);
    expect(full.edge).toBeLessThan(half.edge);
    expect(half.edge).toBeLessThan(1);
  });

  it("closes the shelf's top to a line at the pot's own height", () => {
    const view = shelfView(MIN_LIFT);
    expect(view.depth).toBeCloseTo(0, 9);
    expect(view.edge).toBeGreaterThan(1);
    expect(shelfView(MIN_LIFT - 1).depth).toBe(0);
  });
});
