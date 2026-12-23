import {
  emptyChoice,
  leaveFan,
  namedOf,
  pointAt,
  shownOf,
  stepTo,
  tapAt,
  type RunChoice,
} from "@/flavors/broadside/lib/run-pick";
import { expect, test } from "vitest";

const choice = (over: Partial<RunChoice>): RunChoice => ({
  ...emptyChoice(),
  ...over,
});

test("a tap picks the plate under it, and nothing over empty space", () => {
  const none = emptyChoice();
  expect(tapAt(none, 0).held).toBe(0);
  expect(tapAt(none, 9).held).toBe(9);
  expect(tapAt(none, null)).toBe(none);
});

test("a tap on the plate held lays it back", () => {
  const held = choice({ held: 4 });
  expect(tapAt(held, 4).held).toBeNull();
  expect(tapAt(held, 9).held).toBe(9);
});

test("the plate in hand wins over the plate held", () => {
  expect(shownOf(choice({ held: 2, pointed: 7 }))).toBe(7);
  expect(shownOf(choice({ held: 2 }))).toBe(2);
  expect(shownOf(emptyChoice())).toBeNull();
});

test("a mouse over a plate lifts it and the caption names it", () => {
  const c = pointAt(emptyChoice(), 5);
  expect(shownOf(c)).toBe(5);
  expect(namedOf(c)).toBe(5);
  // Over empty space in the fan's box nothing is in hand; the name stays.
  const empty = pointAt(c, null);
  expect(shownOf(empty)).toBeNull();
  expect(namedOf(empty)).toBe(5);
  // Leaving the fan lays it back, but the caption keeps its name and link.
  const left = leaveFan(c);
  expect(shownOf(left)).toBeNull();
  expect(namedOf(left)).toBe(5);
});

test("a click that lays a plate back is not undone by the pointer resting on it", () => {
  const pointed = pointAt(emptyChoice(), 0);
  const held = tapAt(pointed, 0);
  expect(shownOf(held)).toBe(0);
  const back = tapAt(pointAt(held, 0), 0);
  expect(shownOf(pointAt(back, 0))).toBeNull();
  expect(namedOf(back)).toBeNull();
  // Reaching another plate points again.
  expect(shownOf(pointAt(back, 9))).toBe(9);
});

test("the keyboard puts a plate in hand even over the one just tapped", () => {
  const tapped = tapAt(emptyChoice(), 3);
  const stepped = stepTo(tapped, 3);
  expect(shownOf(stepped)).toBe(3);
  expect(namedOf(stepped)).toBe(3);
});
