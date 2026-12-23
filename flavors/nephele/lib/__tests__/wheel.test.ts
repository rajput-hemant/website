import {
  angleDelta,
  angleOf,
  groupAt,
  sectorOf,
  snap,
  turnTo,
} from "@/flavors/nephele/lib/wheel";
import { expect, test } from "vitest";

test("divides the disc into a sector a group", () => {
  expect(sectorOf(5)).toBe(72);
  expect(sectorOf(0)).toBe(360);
});

test("reads the group in the window from the disc's turn", () => {
  expect(groupAt(0, 5)).toBe(0);
  expect(groupAt(-72, 5)).toBe(1);
  expect(groupAt(-100, 5)).toBe(1);
  expect(groupAt(72, 5)).toBe(4);
  expect(groupAt(-360 * 3 - 144, 5)).toBe(2);
  expect(groupAt(10, 0)).toBe(0);
});

test("turns to a group the short way round", () => {
  expect(turnTo(1, 5, 0)).toBe(-72);
  expect(turnTo(4, 5, 0)).toBe(-288 + 360);
  expect(turnTo(0, 5, -350)).toBe(-360);
  expect(turnTo(-1, 5, 0)).toBe(72);
  for (const from of [-500, -10, 0, 170, 900]) {
    for (let g = 0; g < 5; g++) {
      const t = turnTo(g, 5, from);
      expect(groupAt(t, 5)).toBe(g);
      expect(Math.abs(t - from)).toBeLessThanOrEqual(180);
    }
  }
});

test("snaps a turn square to its nearest sector", () => {
  expect(snap(-30, 5)).toBe(0);
  expect(snap(-40, 5)).toBe(-72);
  expect(snap(400, 5)).toBe(432);
});

test("measures the pointer's turn the short way round", () => {
  expect(angleDelta(170, -170)).toBe(20);
  expect(angleDelta(-170, 170)).toBe(-20);
  expect(angleOf(0, -1)).toBeCloseTo(0);
  expect(angleOf(1, 0)).toBeCloseTo(90);
  expect(angleOf(0, 1)).toBeCloseTo(180);
});
