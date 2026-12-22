import {
  bendText,
  easeLift,
  MOST,
  STRIPS,
  tissueBends,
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
  expect(early.indexOf(Math.max(...early))).toBe(STRIPS - 1);
  expect(late.indexOf(Math.max(...late))).toBeLessThanOrEqual(1);
});

test("writes the bends as CSS angles", () => {
  const text = bendText(1, 4);
  expect(text).toHaveLength(4);
  for (const t of text) expect(t).toMatch(/^\d+\.\ddeg$/);
});

test("eases between lifts and stays inside them", () => {
  expect(easeLift(0, 1, 0)).toBe(0);
  expect(easeLift(0, 1, 1)).toBe(1);
  expect(easeLift(0, 1, 0.5)).toBeCloseTo(0.5);
  expect(easeLift(1, 0, 2)).toBe(0);
});
