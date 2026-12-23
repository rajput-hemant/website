import {
  emptyChoice,
  leaveFan,
  namedOf,
  pointAt,
  shownOf,
  tapAt,
  type RunChoice,
} from "@/flavors/broadside/lib/run-pick";
import { expect, test } from "vitest";

const choice = (over: Partial<RunChoice>): RunChoice => ({
  ...emptyChoice(),
  ...over,
});

test("a tap picks the plate where it lands across the fan", () => {
  const none = emptyChoice();
  expect(tapAt(none, 0, 10).held).toBe(0);
  expect(tapAt(none, 1, 10).held).toBe(9);
  expect(tapAt(none, 0.5, 11).held).toBe(5);
  // Outside the box it picks the nearest end.
  expect(tapAt(none, -0.4, 10).held).toBe(0);
});

test("a tap on the plate held lays it back", () => {
  const held = choice({ held: 4 });
  expect(tapAt(held, 4 / 9, 10).held).toBeNull();
  expect(tapAt(held, 1, 10).held).toBe(9);
});

test("the plate in hand wins over the plate held", () => {
  expect(shownOf(choice({ held: 2, pointed: 7 }))).toBe(7);
  expect(shownOf(choice({ held: 2 }))).toBe(2);
  expect(shownOf(emptyChoice())).toBeNull();
});

test("an empty run picks nothing", () => {
  expect(tapAt(emptyChoice(), 0.5, 0).held).toBeNull();
});

test("a mouse across the fan lifts the plate under it and the caption names it", () => {
  const c = pointAt(emptyChoice(), 0.5, 11);
  expect(shownOf(c)).toBe(5);
  expect(namedOf(c)).toBe(5);
  // Leaving the fan lays it back, but the caption keeps its name and link.
  const left = leaveFan(c);
  expect(shownOf(left)).toBeNull();
  expect(namedOf(left)).toBe(5);
});

test("a click that lays a plate back is not undone by the pointer resting on it", () => {
  const pointed = pointAt(emptyChoice(), 0, 10);
  const held = tapAt(pointed, 0, 10);
  expect(shownOf(held)).toBe(0);
  const back = tapAt(pointAt(held, 0, 10), 0, 10);
  expect(shownOf(pointAt(back, 0.01, 10))).toBeNull();
  expect(namedOf(back)).toBeNull();
  // Reaching another plate points again.
  expect(shownOf(pointAt(back, 1, 10))).toBe(9);
});
