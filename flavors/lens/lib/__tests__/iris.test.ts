import {
  admitted,
  bladeSwing,
  byRecency,
  FIELD,
  openingAt,
  reachesBack,
  ringHalf,
  ringRadii,
  sayStop,
  snapStop,
  stopAtDistance,
} from "@/flavors/lens/lib/iris";
import { describe, expect, test } from "vitest";

const roles = [
  { id: "a", company: "FastLane", start: 100, end: 115 },
  { id: "b", company: "Zunta", start: 120 },
  { id: "c", company: "Lightwork", start: 103, end: 118 },
  { id: "d", company: "Proghit", start: 103, end: 119 },
];

describe("the iris", () => {
  test("newest first: later start, then later end, then the name", () => {
    expect(byRecency(roles).map((r) => r.company)).toEqual([
      "Zunta",
      "Proghit",
      "Lightwork",
      "FastLane",
    ]);
    const tie = [
      { id: "x", company: "B", start: 1, end: 2 },
      { id: "y", company: "A", start: 1, end: 2 },
      { id: "z", company: "C", start: 1 },
    ];
    expect(byRecency(tie).map((r) => r.id)).toEqual(["z", "y", "x"]);
  });

  test("rings grow outward inside the field stop, evenly", () => {
    const radii = ringRadii(6);
    expect(radii).toHaveLength(6);
    for (let i = 1; i < radii.length; i++)
      expect(radii[i] ?? 0).toBeGreaterThan(radii[i - 1] ?? 0);
    expect((radii.at(-1) ?? 0) + ringHalf(6)).toBeLessThanOrEqual(FIELD);
    expect(ringRadii(0)).toEqual([]);
    expect(ringRadii(1)).toHaveLength(1);
  });

  test("the opening clears each admitted ring and opens smoothly between stops", () => {
    const radii = ringRadii(4);
    for (let s = 0; s < 4; s++) {
      expect(openingAt(s, 4)).toBeGreaterThan(radii[s] ?? 0);
      if (s < 3) expect(openingAt(s, 4)).toBeLessThan(radii[s + 1] ?? 0);
    }
    const mid = openingAt(1.5, 4);
    expect(mid).toBeGreaterThan(openingAt(1, 4));
    expect(mid).toBeLessThan(openingAt(2, 4));
    expect(openingAt(-3, 4)).toBe(openingAt(0, 4));
    expect(openingAt(9, 4)).toBe(openingAt(3, 4));
    expect(openingAt(0, 0)).toBe(0);
  });

  test("snaps to whole stops and reads a press by the ring it lands in", () => {
    expect(snapStop(1.4, 4)).toBe(1);
    expect(snapStop(1.6, 4)).toBe(2);
    expect(snapStop(-2, 4)).toBe(0);
    expect(snapStop(7, 4)).toBe(3);
    const radii = ringRadii(4);
    radii.forEach((r, i) => expect(stopAtDistance(r, 4)).toBe(i));
    expect(stopAtDistance(0, 4)).toBe(0);
    expect(stopAtDistance(999, 4)).toBe(3);
  });

  test("the blades swing in as the iris closes, none wide open", () => {
    expect(bladeSwing(FIELD)).toBe(0);
    expect(bladeSwing(0)).toBeGreaterThan(bladeSwing(FIELD / 2));
  });

  test("each stop admits one more role and reaches further back", () => {
    const newest = byRecency(roles);
    expect(admitted(newest, 0).map((r) => r.company)).toEqual(["Zunta"]);
    expect(admitted(newest, 3)).toHaveLength(4);
    expect(reachesBack(newest, 0)).toBe(120);
    expect(reachesBack(newest, 1)).toBe(103);
    expect(reachesBack(newest, 3)).toBe(100);
    expect(reachesBack([], 0)).toBeNull();
  });

  test("says the stop and the roles in the beam", () => {
    const newest = byRecency(roles);
    expect(sayStop(newest, 0)).toBe("Stop 1 of 4, stopped down: Zunta");
    expect(sayStop(newest, 1)).toBe("Stop 2 of 4, open: Zunta, Proghit");
    expect(sayStop(newest, 3)).toBe(
      "Stop 4 of 4, wide open: Zunta, Proghit, Lightwork, FastLane"
    );
    expect(sayStop([], 0)).toBe("");
  });
});
