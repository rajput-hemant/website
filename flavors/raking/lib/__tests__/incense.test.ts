import {
  ASH_H,
  ASH_W,
  dayOf,
  footAt,
  meander,
  nearestShare,
  pointAt,
  sharesOf,
  stopAt,
} from "@/flavors/raking/lib/incense";
import { describe, expect, test } from "vitest";

describe("the incense clock", () => {
  const trail = meander();

  test("the trail starts top left and stays in the box", () => {
    const start = pointAt(trail, 0);
    expect(start.x).toBeLessThan(ASH_W / 4);
    expect(start.y).toBeLessThan(ASH_H / 4);
    for (const p of trail.points) {
      expect(p.x).toBeGreaterThanOrEqual(0);
      expect(p.x).toBeLessThanOrEqual(ASH_W);
      expect(p.y).toBeGreaterThanOrEqual(0);
      expect(p.y).toBeLessThanOrEqual(ASH_H);
    }
    expect(trail.run.at(-1)).toBeCloseTo(trail.length);
    expect(trail.d.startsWith("M")).toBe(true);
  });

  test("with four rows, an even count, it ends at the bottom left", () => {
    const end = pointAt(trail, 1);
    expect(end.x).toBeLessThan(ASH_W / 4);
    expect(end.y).toBeGreaterThan((ASH_H * 3) / 4);
  });

  test("a point on the trail projects back to its own share", () => {
    for (const t of [0, 0.1, 0.33, 0.5, 0.77, 1]) {
      const p = pointAt(trail, t);
      expect(nearestShare(trail, p.x, p.y)).toBeCloseTo(t, 3);
    }
    // Off the trail, the nearest run wins: just under the first row.
    const p = pointAt(trail, 0.05);
    expect(nearestShare(trail, p.x, p.y + 6)).toBeCloseTo(0.05, 2);
  });

  test("dates fall by their day between the first entry and the page's date", () => {
    expect(dayOf("1970-01-02")).toBe(1);
    expect(
      sharesOf(
        ["2020-01-01", "2020-01-11", "2020-01-21"],
        "2020-01-01",
        "2020-01-21"
      )
    ).toEqual([0, 0.5, 1]);
    // A span of no days puts every entry at the end.
    expect(sharesOf(["2020-01-01"], "2020-01-01", "2020-01-01")).toEqual([1]);
    // Outside the span, held to the ends.
    expect(
      sharesOf(["2019-01-01", "2030-01-01"], "2020-01-01", "2021-01-01")
    ).toEqual([0, 1]);
  });

  test("the ember reads the last stop it burnt past; the end is the last stop", () => {
    const stops = [0, 0.4, 1, 1];
    expect(stopAt(stops, 0)).toBe(0);
    expect(stopAt(stops, 0.39)).toBe(0);
    expect(stopAt(stops, 0.4)).toBe(1);
    expect(stopAt(stops, 0.99)).toBe(1);
    expect(stopAt(stops, 1)).toBe(3);
  });

  test("a single row and degenerate trails stay safe", () => {
    const one = meander(1);
    expect(one.length).toBeGreaterThan(0);
    expect(pointAt(one, 0.5).y).toBe(40);
    // Room left above the first run for its tags.
    expect(pointAt(meander(4, ASH_W, ASH_H, 40, 66), 0).y).toBe(66);
    expect(pointAt(meander(4, ASH_W, ASH_H, 40, 66), 1).y).toBe(ASH_H - 40);
    expect(nearestShare({ points: [], run: [], length: 0, d: "" }, 1, 1)).toBe(
      0
    );
    expect(pointAt({ points: [], run: [], length: 0, d: "" }, 0.5)).toEqual({
      x: 0,
      y: 0,
    });
  });
});

describe("footAt", () => {
  const trail = meander(4, 640, 260, 40, 66);

  test("takes the tag pressed under, though an earlier run passes nearer", () => {
    const stops = [0, 0.5, 1];
    const foot = pointAt(trail, 0.5);
    expect(footAt(trail, stops, foot.x, foot.y + 12, 1, 1)).toBe(0.5);
  });

  test("answers nothing further than its reach, and a tie with the later", () => {
    const foot = pointAt(trail, 0);
    expect(footAt(trail, [0], foot.x, foot.y + 20, 1, 1)).toBeUndefined();
    expect(footAt(trail, [0], foot.x, foot.y + 20, 1, 0.5)).toBe(0);
    expect(footAt(trail, [1, 1], 0, 0, 0, 0)).toBe(1);
  });
});
