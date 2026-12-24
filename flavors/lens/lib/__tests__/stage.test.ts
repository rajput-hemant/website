import { describe, expect, it } from "vitest";

import {
  clampFocus,
  nextPlane,
  planeInFocus,
  planeLook,
  PLANES,
  planesAround,
  sayFocus,
} from "../stage";

describe("the planes of a slide", () => {
  it("stand top to bottom inside the focus travel", () => {
    const depths = PLANES.map((p) => p.depth);
    expect(depths).toEqual([...depths].sort((a, b) => a - b));
    expect(Math.min(...depths)).toBeGreaterThan(0);
    expect(Math.max(...depths)).toBeLessThan(100);
  });

  it("is sharp at its depth and dissolves away from it", () => {
    const sharp = planeLook(50, 50);
    expect(sharp.blur).toBe(0);
    expect(sharp.opacity).toBe(1);
    const near = planeLook(56, 50);
    const far = planeLook(90, 50);
    expect(near.blur).toBeGreaterThan(0);
    expect(far.blur).toBeGreaterThan(near.blur);
    expect(far.opacity).toBeLessThan(near.opacity);
    expect(planeLook(100, 0).blur).toBeLessThanOrEqual(10);
    expect(planeLook(100, 0).opacity).toBeGreaterThan(0);
  });

  it("keeps the focus on the travel", () => {
    expect(clampFocus(-5)).toBe(0);
    expect(clampFocus(140)).toBe(100);
    expect(clampFocus(Number.NaN)).toBe(50);
  });
});

describe("what is in focus", () => {
  it("names the plane within the depth of field, and none between", () => {
    expect(planeInFocus(50)?.id).toBe("specimen");
    expect(planeInFocus(17)?.id).toBe("label");
    expect(planeInFocus(32)).toBeNull();
    const [above, below] = planesAround(32);
    expect(above?.id).toBe("label");
    expect(below?.id).toBe("specimen");
  });

  it("racks to the next plane and holds at the ends", () => {
    expect(nextPlane(50, 1)).toBe(86);
    expect(nextPlane(50, -1)).toBe(14);
    expect(nextPlane(30, 1)).toBe(50);
    expect(nextPlane(86, 1)).toBe(100);
    expect(nextPlane(14, -1)).toBe(0);
  });

  it("says where the focus is in words", () => {
    expect(sayFocus(50)).toBe("50 µm: the specimen, in focus");
    expect(sayFocus(32)).toBe("32 µm: between the label and the specimen");
    expect(sayFocus(0)).toBe("0 µm: above the label, nothing in focus");
    expect(sayFocus(100)).toBe("100 µm: below the underside, nothing in focus");
  });
});
