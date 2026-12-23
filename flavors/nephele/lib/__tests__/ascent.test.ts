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
} from "@/flavors/nephele/lib/ascent";
import type { Genus } from "@/flavors/nephele/lib/atlas/cloud";
import {
  ASCENT_KM,
  fitCloud,
  FRAME_H,
  toV,
} from "@/flavors/nephele/lib/atlas/frame";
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

  test("draws a cloud in the window at the tape's own scale and height", () => {
    const genus: Genus = "stratocumulus";
    const cloud = {
      genus,
      base: 0.7,
      top: 1.5,
      box: { x0: -2, y0: 0.6, z0: -1, x1: 2, y1: 1.6, z1: 1 },
    };
    const fit = fitCloud(cloud, "ascent");
    const km = FRAME_H * ASCENT_KM;
    // Drawn with its middle on the reading line, a kilometre to a tape's kilometre.
    expect(toV(fit, levelOf(cloud))).toBeCloseTo(FRAME_H / 2);
    expect(toV(fit, cloud.base) - toV(fit, cloud.top)).toBeCloseTo(0.8 * km);
    // The window moves it by the reading less its level (the CSS and the
    // shader's --nf-sink): then every height sits where the tape reads it.
    for (const alt of [0, 0.48, 1.1, 4]) {
      const sink = (alt - levelOf(cloud)) * km;
      const tape = (h: number) => FRAME_H / 2 + (alt - h) * km;
      expect(toV(fit, cloud.base) + sink).toBeCloseTo(tape(cloud.base));
      expect(toV(fit, cloud.top) + sink).toBeCloseTo(tape(cloud.top));
    }
    // Above the ground at the foot of the climb.
    expect(toV(fit, cloud.base) - levelOf(cloud) * km).toBeLessThan(
      FRAME_H / 2
    );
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
