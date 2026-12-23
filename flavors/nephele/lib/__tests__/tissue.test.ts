import {
  easeLift,
  MOST,
  poseVars,
  RESTING,
  STRIPS,
  tissueBends,
  tissuePoses,
} from "@/flavors/nephele/lib/tissue";
import { expect, test } from "vitest";

const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);

test("bends the tissue by the whole turn, shared over the strips", () => {
  expect(tissueBends(0)).toEqual(Array.from({ length: STRIPS }, () => 0));
  expect(sum(tissueBends(1))).toBeCloseTo(MOST);
  expect(sum(tissueBends(0.5))).toBeCloseTo(MOST / 2);
  expect(sum(tissueBends(4))).toBeCloseTo(MOST);
});

test("folds near the free edge first and near the spine at the end", () => {
  const early = tissueBends(0.1);
  const late = tissueBends(1);
  expect(early.indexOf(Math.max(...early))).toBeGreaterThanOrEqual(STRIPS - 2);
  expect(late.indexOf(Math.max(...late))).toBe(0);
});

test("lays the strips flat and edge to edge at rest", () => {
  for (const pose of tissuePoses(0)) {
    expect(pose).toEqual({ x: 0, z: 0, deg: 0, face: 1, ink: 1 });
  }
});

test("hinges each strip on the free edge of the one before it", () => {
  const poses = tissuePoses(0.4);
  for (let k = 1; k < poses.length; k++) {
    const before = poses[k - 1];
    const pose = poses[k];
    if (!before || !pose) continue;
    const rad = (before.deg * Math.PI) / 180;
    // Strip k's spine edge rests at -k; its hinge is strip k-1's free edge.
    expect(pose.x - k).toBeCloseTo(before.x - (k - 1) - Math.cos(rad));
    expect(pose.z).toBeCloseTo(before.z + Math.sin(rad));
  }
});

test("shows the resting curl whole and the lifted sheet not at all", () => {
  for (const pose of tissuePoses(RESTING)) {
    expect(pose.face).toBe(1);
    expect(pose.ink).toBe(1);
  }
  // Fully lifted, every strip has turned past edge-on and is gone: no line
  // stands through the facing page.
  for (const pose of tissuePoses(1)) {
    expect(pose.deg).toBeGreaterThan(98);
    expect(pose.face).toBe(0);
    expect(pose.ink).toBe(0);
  }
  // The key fades before the paper does.
  for (const pose of tissuePoses(0.7)) {
    expect(pose.ink).toBeLessThanOrEqual(pose.face);
  }
});

test("writes a pose as CSS custom properties, with no negative zero", () => {
  const vars = poseVars({ x: -0.00001, z: 0.5, deg: 12.34, face: 1, ink: 0.5 });
  expect(vars).toEqual({
    "--x": "0.000",
    "--z": "0.500",
    "--b": "12.3deg",
    "--o": "1.00",
    "--i": "0.50",
  });
});

test("eases between lifts and stays inside them", () => {
  expect(easeLift(0, 1, 0)).toBe(0);
  expect(easeLift(0, 1, 1)).toBe(1);
  expect(easeLift(0, 1, 0.5)).toBeCloseTo(0.5);
  expect(easeLift(1, 0, 2)).toBe(0);
});
