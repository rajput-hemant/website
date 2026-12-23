import { shownOf, tapAt } from "@/flavors/broadside/lib/run-pick";
import { expect, test } from "vitest";

test("a tap picks the plate under it and holds it", () => {
  const none = { held: null, pointed: null };
  expect(tapAt(none, 0, 10).held).toBe(0);
  expect(tapAt(none, 1, 10).held).toBe(9);
  expect(tapAt(none, 0.5, 11).held).toBe(5);
  // Out of the box, the nearest edge.
  expect(tapAt(none, -0.4, 10).held).toBe(0);
});

test("a tap on the plate held lays it back", () => {
  const held = { held: 4, pointed: null };
  expect(tapAt(held, 4 / 9, 10).held).toBeNull();
  expect(tapAt(held, 1, 10).held).toBe(9);
});

test("the row in hand wins over the plate held", () => {
  expect(shownOf({ held: 2, pointed: 7 })).toBe(7);
  expect(shownOf({ held: 2, pointed: null })).toBe(2);
  expect(shownOf({ held: null, pointed: null })).toBeNull();
});

test("an empty run picks nothing", () => {
  expect(tapAt({ held: null, pointed: null }, 0.5, 0).held).toBeNull();
});
