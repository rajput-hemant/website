import {
  BRIDGE_BARS,
  coveredWheels,
  WHEEL_ORDER,
} from "@/flavors/calibre/lib/scene/reveal";
import { describe, expect, it } from "vitest";

describe("coveredWheels", () => {
  it("finds a wheel under every bridge", () => {
    for (const [a, b, w] of BRIDGE_BARS) {
      const under = coveredWheels(a, b, w);
      expect(under.length).toBeGreaterThan(0);
      for (const k of under) expect(WHEEL_ORDER[k]).toBeDefined();
    }
  });

  it("reveals the barrel under the first bridge", () => {
    const [a, b, w] = BRIDGE_BARS[0] ?? [{ x: 0, y: 0 }, { x: 0, y: 0 }, 0];
    expect(coveredWheels(a, b, w)).toContain(WHEEL_ORDER.indexOf("barrel"));
  });

  it("falls back to the nearest wheel when a bridge covers none", () => {
    const under = coveredWheels({ x: 5, y: 5 }, { x: 6, y: 5 }, 0.05);
    expect(under).toHaveLength(1);
  });
});
