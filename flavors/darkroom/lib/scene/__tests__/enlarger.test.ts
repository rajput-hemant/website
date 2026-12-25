import {
  enlargement,
  enlargerHeight,
  enlargerText,
  exposureFactor,
  heightAt,
  MAX_ENLARGE,
  secondsText,
  setEnlargerHeight,
  stepSeconds,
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

describe("the enlarger column under a pointer", () => {
  it("puts the head all the way up at the top and down at the bottom", () => {
    expect(heightAt(100, 100, 200)).toBe(100);
    expect(heightAt(300, 100, 200)).toBe(0);
    expect(heightAt(200, 100, 200)).toBe(50);
  });

  it("clamps a pointer dragged past either end", () => {
    expect(heightAt(-40, 100, 200)).toBe(100);
    expect(heightAt(900, 100, 200)).toBe(0);
  });

  it("reads no travel as the head down", () => {
    expect(heightAt(150, 100, 0)).toBe(0);
  });

  it("says the height and the enlargement", () => {
    expect(enlargerText(0)).toBe("Head 0% up, print 1.0 times");
    expect(enlargerText(100)).toBe(
      `Head 100% up, print ${MAX_ENLARGE.toFixed(1)} times, exposures ${(MAX_ENLARGE ** 2).toFixed(1)} times as long`
    );
  });

  it("lengthens every step of the strip by the square of the enlargement", () => {
    expect(exposureFactor(0)).toBe(1);
    expect(exposureFactor(1)).toBeCloseTo(MAX_ENLARGE ** 2);
    expect([0, 1, 2, 3, 4].map((i) => stepSeconds(i, 0))).toEqual([
      2, 4, 8, 16, 32,
    ]);
    expect(stepSeconds(0, 1)).toBeCloseTo(2 * MAX_ENLARGE ** 2);
  });

  it("prints a step's time in tenths under ten seconds", () => {
    expect(secondsText(2)).toBe("2 s");
    expect(secondsText(2.94)).toBe("2.9 s");
    expect(secondsText(38.72)).toBe("39 s");
  });
});
