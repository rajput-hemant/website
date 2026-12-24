import {
  balanceAngle,
  DIVISIONS,
  letterWords,
  panDrop,
  ringKeys,
  STOP_DEG,
  wordsIn,
  wordsText,
} from "@/flavors/ringdown/lib/harmonograph/balance";
import { describe, expect, it } from "vitest";

describe("the letter balance", () => {
  it("weighs a letter in its words, its answers counted in", () => {
    expect(wordsIn("")).toBe(0);
    expect(wordsIn("  Hello, world!  ")).toBe(2);
    expect(wordsIn("It's a don\u2019t-stop letter")).toBe(5);
    expect(wordsIn("Привет мир 2026")).toBe(3);
    expect(letterWords("How do you work?", ["Slowly.", "And well."])).toBe(7);
  });

  it("stands at 45 degrees for a hundred words and closes toward the stop", () => {
    expect(balanceAngle(0)).toBe(0);
    expect(balanceAngle(100)).toBeCloseTo(45, 6);
    expect(balanceAngle(-5)).toBe(0);
    expect(balanceAngle(Number.NaN)).toBe(0);
    expect(balanceAngle(1e9)).toBe(STOP_DEG);
    const angles = DIVISIONS.map(balanceAngle);
    for (let i = 1; i < angles.length; i++) {
      expect(angles[i]).toBeGreaterThan(angles[i - 1] ?? 0);
    }
  });

  it("rings down to the reading and ends exactly on it", () => {
    const keys = ringKeys(0, 45);
    expect(keys[0]).toEqual({ offset: 0, deg: 0 });
    expect(keys.at(-1)).toEqual({ offset: 1, deg: 45 });
    // It overshoots once, as a pendulum does, and never leaves the quadrant.
    expect(Math.max(...keys.map((k) => k.deg))).toBeGreaterThan(45);
    for (const k of keys) {
      expect(k.deg).toBeGreaterThanOrEqual(0);
      expect(k.deg).toBeLessThanOrEqual(STOP_DEG);
    }
  });

  it("sinks the pan as the pendulum rises", () => {
    expect(panDrop(0, 20)).toBe(0);
    expect(panDrop(90, 20)).toBeCloseTo(20, 6);
  });

  it("names the weight", () => {
    expect(wordsText(0)).toBe("no words");
    expect(wordsText(1)).toBe("1 word");
    expect(wordsText(214)).toBe("214 words");
  });
});
