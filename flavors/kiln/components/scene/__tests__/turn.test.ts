import { afterEach, describe, expect, it } from "vitest";

import { COAST_DRAG, onSpin, turn, turnBy } from "../turn";

afterEach(() => {
  turn.delta = 0;
  turn.fling = 0;
  turn.dragging = false;
});

describe("turnBy", () => {
  it("glides with motion: a fling that coasts exactly the asked turn", () => {
    turnBy(Math.PI / 4, true);
    // A coast at v slowing by exp(-DRAG t) covers v / DRAG.
    expect(turn.fling / COAST_DRAG).toBeCloseTo(Math.PI / 4, 6);
    expect(turn.delta).toBe(0);
  });

  it("steps without motion", () => {
    turnBy(-Math.PI / 4, false);
    turnBy(-Math.PI / 4, false);
    expect(turn.delta).toBeCloseTo(-Math.PI / 2, 6);
    expect(turn.fling).toBe(0);
  });

  it("tells the frame sampler a key's turn is under way, then let go", () => {
    const heard: boolean[] = [];
    const off = onSpin((held) => heard.push(held));
    turnBy(Math.PI / 4, true);
    off();
    expect(heard).toEqual([true, false]);
  });
});
