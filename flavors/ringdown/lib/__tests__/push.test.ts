import { describe, expect, it } from "vitest";

import { CLICK, MOST, pushFrom } from "../harmonograph/push";

const rect = {
  left: 0,
  top: 0,
  right: 400,
  bottom: 200,
  width: 400,
  height: 200,
};

describe("a press on the instrument", () => {
  it("pushes the way a drag went, within the most a drag may give", () => {
    const push = pushFrom(rect, { x: 100, y: 100 }, 160, 100, "mouse");
    expect(push?.[0]).toBeGreaterThan(0);
    expect(push?.[1]).toBeCloseTo(0);
    const hard = pushFrom(rect, { x: 0, y: 199 }, 399, 1, "mouse");
    expect(hard).toEqual([MOST, MOST]);
  });

  it("pushes a click from the middle towards the pointer", () => {
    const push = pushFrom(rect, { x: 300, y: 100 }, 300, 100, "mouse");
    expect(push?.[0]).toBeCloseTo(CLICK);
    expect(push?.[1]).toBeCloseTo(0);
  });

  it("still pushes a click dead centre", () => {
    const push = pushFrom(rect, { x: 200, y: 100 }, 200, 100, "mouse");
    expect(push).not.toBeNull();
    expect(Math.hypot(push?.[0] ?? 0, push?.[1] ?? 0)).toBeCloseTo(CLICK);
  });

  it("withdraws a press let go off the instrument", () => {
    expect(pushFrom(rect, { x: 100, y: 100 }, 500, 100, "mouse")).toBeNull();
  });

  it("takes no push from a tap on touch, only from a drag", () => {
    expect(pushFrom(rect, { x: 100, y: 100 }, 101, 100, "touch")).toBeNull();
    expect(
      pushFrom(rect, { x: 100, y: 100 }, 140, 100, "touch")
    ).not.toBeNull();
  });

  it("ignores a stage with no size", () => {
    const flat = { ...rect, right: 0, width: 0 };
    expect(pushFrom(flat, { x: 0, y: 0 }, 0, 0, "mouse")).toBeNull();
  });
});
