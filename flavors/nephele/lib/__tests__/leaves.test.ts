import {
  bindParts,
  LEAF_HOLDS,
  sectionCost,
  toolsCost,
} from "@/flavors/nephele/lib/leaves";
import { expect, test } from "vitest";

test("binds short parts onto one leaf, in order", () => {
  expect(bindParts([300, 300, 300], 1000)).toEqual([[0, 1, 2]]);
  expect(bindParts([600, 300, 300, 600], 1000)).toEqual([
    [0, 1],
    [2, 3],
  ]);
});

test("gives a part too long for any leaf one to itself", () => {
  expect(bindParts([200, 1800, 200], 1000)).toEqual([[0], [1], [2]]);
  expect(bindParts([], 1000)).toEqual([]);
});

test("costs a part by its heading, its text and its figure", () => {
  expect(sectionCost(400, true)).toBeGreaterThan(sectionCost(400));
  expect(sectionCost(400)).toBeGreaterThan(400);
  expect(toolsCost(8)).toBeGreaterThan(toolsCost(2));
  expect(toolsCost(0)).toBe(toolsCost(1));
  // Two short notes share a leaf; a long one does not take another.
  const costs = [sectionCost(150), sectionCost(230), sectionCost(900)];
  expect(bindParts(costs, LEAF_HOLDS)).toEqual([[0, 1], [2]]);
});
