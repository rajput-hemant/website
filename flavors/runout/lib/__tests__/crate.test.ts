import { describe, expect, it } from "vitest";

import { clampIndex, flipsFor, keyTarget } from "../crate";

describe("clampIndex", () => {
  it("keeps an index inside the crate", () => {
    expect(clampIndex(-3, 9)).toBe(0);
    expect(clampIndex(4, 9)).toBe(4);
    expect(clampIndex(12, 9)).toBe(8);
    expect(clampIndex(2.7, 9)).toBe(2);
  });

  it("is 0 for an empty crate or a bad number", () => {
    expect(clampIndex(3, 0)).toBe(0);
    expect(clampIndex(Number.NaN, 9)).toBe(0);
    expect(clampIndex(Number.POSITIVE_INFINITY, 9)).toBe(0);
  });
});

describe("flipsFor", () => {
  it("flips whole sleeves, towards zero", () => {
    expect(flipsFor(0)).toBe(0);
    expect(flipsFor(55)).toBe(0);
    expect(flipsFor(56)).toBe(1);
    expect(flipsFor(170)).toBe(3);
    expect(flipsFor(-57)).toBe(-1);
  });

  it("ignores a bad delta or step", () => {
    expect(flipsFor(Number.NaN)).toBe(0);
    expect(flipsFor(100, 0)).toBe(0);
  });
});

describe("keyTarget", () => {
  it("moves forward and back, and jumps to either end", () => {
    expect(keyTarget("ArrowDown", 0, 9)).toBe(1);
    expect(keyTarget("ArrowRight", 8, 9)).toBe(8);
    expect(keyTarget("ArrowUp", 0, 9)).toBe(0);
    expect(keyTarget("ArrowLeft", 5, 9)).toBe(4);
    expect(keyTarget("Home", 5, 9)).toBe(0);
    expect(keyTarget("End", 0, 9)).toBe(8);
  });

  it("ignores other keys", () => {
    expect(keyTarget("Enter", 2, 9)).toBeNull();
    expect(keyTarget("a", 2, 9)).toBeNull();
  });
});
