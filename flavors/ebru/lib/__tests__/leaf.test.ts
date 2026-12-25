import { shownTurn, TURN_REACH, turnForDrag } from "@/flavors/ebru/lib/leaf";
import { gestureOf } from "@/flavors/ebru/lib/marbling/hand";
import { describe, expect, it } from "vitest";

describe("turning a leaf of the pattern book", () => {
  it("turns a leaf over as it is drawn left, and back as it is drawn right", () => {
    expect(turnForDrag(-100, 400, 1)).toBeCloseTo(100 / (400 * TURN_REACH));
    expect(turnForDrag(100, 400, -1)).toBeCloseTo(100 / (400 * TURN_REACH));
  });

  it("is no turn when drawn the other way, and never more than a whole one", () => {
    expect(turnForDrag(80, 400, 1)).toBe(0);
    expect(turnForDrag(-80, 400, -1)).toBe(0);
    expect(turnForDrag(-2000, 400, 1)).toBe(1);
    expect(turnForDrag(-10, 0, 1)).toBeLessThanOrEqual(1);
  });

  it("holds a leaf no further than upright: over it rises, back it is laid down", () => {
    expect(shownTurn(0, 1)).toBe(0);
    expect(shownTurn(1, 1)).toBe(0.5);
    expect(shownTurn(0, -1)).toBe(0.5);
    expect(shownTurn(1, -1)).toBe(0);
    expect(shownTurn(0.5, 1)).toBeCloseTo(0.25);
    expect(shownTurn(3, 1)).toBe(0.5);
  });
});

describe("the tools for the bath", () => {
  it("the bare hand works as before: hover draws, a press combs, a click drops", () => {
    expect(gestureOf("hand", false)).toEqual({
      hoverDraws: true,
      dragDraws: true,
      dragCombs: true,
      tapDrops: true,
    });
    expect(gestureOf("hand", true).dragCombs).toBe(false);
    expect(gestureOf("hand", true).hoverDraws).toBe(false);
  });

  it("each tool does its own work only", () => {
    expect(gestureOf("comb", true).dragCombs).toBe(true);
    expect(gestureOf("comb", false).hoverDraws).toBe(false);
    expect(gestureOf("stylus", false).dragCombs).toBe(false);
    expect(gestureOf("stylus", true).tapDrops).toBe(false);
    expect(gestureOf("drops", false).dragDraws).toBe(false);
    expect(gestureOf("drops", true).tapDrops).toBe(true);
  });
});
