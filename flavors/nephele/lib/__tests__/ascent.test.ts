import {
  airBefore,
  altitudeAt,
  ascentOrder,
  bandAt,
  boundariesBefore,
  etageAt,
  levelOf,
  positionIn,
  reading,
  sinkOf,
} from "@/flavors/nephele/lib/ascent";
import { describe, expect, test } from "vitest";

describe("the ascent", () => {
  test("orders clouds by the middle of their height, lowest first", () => {
    const clouds = [
      { index: 0, base: 6, top: 12 },
      { index: 1, base: 0.5, top: 2 },
      { index: 2, base: 2, top: 4 },
    ];
    expect(levelOf({ base: 0.5, top: 2 })).toBe(1.25);
    expect(ascentOrder(clouds).map((c) => c.index)).toEqual([1, 2, 0]);
  });

  test("names the étage at a height", () => {
    expect(etageAt(0.4)).toMatch(/Low/);
    expect(etageAt(4)).toMatch(/Middle/);
    expect(etageAt(9)).toMatch(/High/);
  });

  test("leaves air before a band in proportion to the climb, capped", () => {
    expect(airBefore([1, 3, 3, 12])).toEqual([9, 18, 0, 60]);
  });

  test("marks the band that crosses into a new étage", () => {
    expect(boundariesBefore([1, 1.5, 4, 9])).toEqual([
      null,
      null,
      expect.stringMatching(/Middle/),
      expect.stringMatching(/High/),
    ]);
  });

  test("reads each band's level at its middle and the ground before the first", () => {
    const levels = [1, 4, 9];
    expect(altitudeAt(-1, levels)).toBe(0);
    expect(altitudeAt(0.5, levels)).toBe(1);
    expect(altitudeAt(1.5, levels)).toBe(4);
    expect(altitudeAt(2, levels)).toBe(6.5);
    expect(altitudeAt(2.5, levels)).toBe(9);
    expect(altitudeAt(10, levels)).toBe(10.5);
    expect(altitudeAt(0, [])).toBe(0);
  });

  test("keeps the band in hand inside the column", () => {
    expect(bandAt(-0.5, 3)).toBe(0);
    expect(bandAt(1.7, 3)).toBe(1);
    expect(bandAt(9, 3)).toBe(2);
    expect(bandAt(1, 0)).toBe(-1);
  });

  test("sinks a cloud only once its level is passed, and never lifts the first", () => {
    expect(sinkOf(0.5, 1)).toBeLessThan(0);
    expect(sinkOf(1.5, 1)).toBe(0);
    expect(sinkOf(3, 1)).toBeCloseTo(0.55);
    expect(sinkOf(-1, 0)).toBe(0);
  });

  test("finds the reading line's place among the bands", () => {
    const tops = [100, 300, 500];
    const bottoms = [300, 500, 700];
    expect(positionIn(tops, bottoms, 0)).toBe(-0.5);
    expect(positionIn(tops, bottoms, 200)).toBe(0.5);
    expect(positionIn(tops, bottoms, 450)).toBe(1.75);
    expect(positionIn(tops, bottoms, 900)).toBe(3.99);
    expect(positionIn([], [], 10)).toBe(-1);
  });

  test("reads metres under a kilometre and tenths above", () => {
    expect(reading(0.404)).toBe("400 m");
    expect(reading(0.48)).toBe("480 m");
    expect(reading(4.25)).toBe("4.3 km");
  });
});
