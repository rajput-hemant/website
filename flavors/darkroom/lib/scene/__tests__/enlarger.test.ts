import {
  enlargement,
  enlargerHeight,
  MAX_ENLARGE,
  setEnlargerHeight,
  subscribeEnlarger,
} from "@/flavors/darkroom/lib/scene/enlarger";
import { describe, expect, it, vi } from "vitest";

describe("the enlarger head", () => {
  it("prints the whole frame at the bottom and the tightest crop at the top", () => {
    expect(enlargement(0)).toBe(1);
    expect(enlargement(1)).toBe(MAX_ENLARGE);
    expect(enlargement(0.5)).toBeCloseTo(1 + (MAX_ENLARGE - 1) / 2);
  });

  it("never prints past its travel", () => {
    expect(enlargement(-2)).toBe(1);
    expect(enlargement(4)).toBe(MAX_ENLARGE);
  });

  it("clamps the height and only tells listeners of a change", () => {
    const heard = vi.fn();
    const stop = subscribeEnlarger(heard);
    setEnlargerHeight(3);
    expect(enlargerHeight()).toBe(1);
    setEnlargerHeight(1);
    expect(heard).toHaveBeenCalledTimes(1);
    stop();
    setEnlargerHeight(0);
    expect(heard).toHaveBeenCalledTimes(1);
    expect(enlargerHeight()).toBe(0);
  });
});
