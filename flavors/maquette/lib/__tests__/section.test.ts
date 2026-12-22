import { DEFAULT_SITE } from "@/flavors/maquette/lib/model";
import { bayAt, siteSize } from "@/flavors/maquette/lib/scene/axo";
import {
  cutBay,
  cutStop,
  MIN_CUT,
  toolsAt,
} from "@/flavors/maquette/lib/section";
import { describe, expect, it } from "vitest";

describe("the section plane", () => {
  it("cuts deeper with every section read, never past the last sliver", () => {
    const stops = [0, 1, 2, 3].map((k) => cutStop(k, 4));
    for (let k = 1; k < stops.length; k++) {
      expect(stops[k]).toBeLessThan(stops[k - 1] ?? 1);
    }
    expect(Math.min(...stops)).toBeGreaterThan(MIN_CUT);
    expect(Math.max(...stops)).toBeLessThan(1);
  });

  it("names the bay column the plane is in", () => {
    expect(cutBay(1, 4)).toBe(3);
    expect(cutBay(0.5, 4)).toBe(1);
    expect(cutBay(0.51, 4)).toBe(2);
    expect(cutBay(MIN_CUT, 4)).toBe(0);
  });

  it("reads the cut bay's tools row by row, an open bay where the stack runs out", () => {
    const tools = ["a", "b", "c", "d", "e", "f", "g"];
    expect(toolsAt(tools, 0, 4, 2)).toEqual(["a", "e"]);
    expect(toolsAt(tools, 3, 4, 2)).toEqual(["d", null]);
  });
});

describe("dropping a block on the 404's site", () => {
  it("covers the two-by-two bays round the point, and nothing off the card", () => {
    const { w, d } = siteSize(DEFAULT_SITE);
    expect(bayAt(DEFAULT_SITE, 0, 0)).toEqual({ i: 7, j: 5 });
    expect(bayAt(DEFAULT_SITE, w, 0)).toBeNull();
    expect(bayAt(DEFAULT_SITE, 0, -d)).toBeNull();
  });
});
