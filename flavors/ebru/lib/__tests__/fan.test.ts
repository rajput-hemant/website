import { describe, expect, it } from "vitest";

import {
  bladeAngle,
  bladeAt,
  bladeForKey,
  FAN_RANGE,
  FAN_START,
  fanStep,
} from "../fan";

/** A point at `angle` degrees (clockwise from up) and `r` px from the rivet. */
const at = (angle: number, r: number): [number, number] => {
  const a = (angle * Math.PI) / 180;
  return [Math.sin(a) * r, -Math.cos(a) * r];
};

describe("the fan deck's geometry", () => {
  it("spreads the blades evenly over the sweep", () => {
    expect(fanStep(1, 9)).toBe(FAN_RANGE / 8);
    expect(bladeAngle(0, 0.5, 9)).toBe(FAN_START);
    expect(bladeAngle(8, 1, 9)).toBe(FAN_START + FAN_RANGE);
    expect(fanStep(1, 1)).toBe(FAN_RANGE);
  });

  it("finds the blade under a point by its angle about the rivet", () => {
    for (let i = 0; i < 9; i++) {
      const [dx, dy] = at(bladeAngle(i, 0.8, 9), 300);
      expect(bladeAt(dx, dy, 0.8, 9, 400)).toBe(i);
    }
  });

  it("finds nothing near the rivet, past the tips, or off either edge", () => {
    expect(bladeAt(...at(20, 40), 0.8, 9, 400)).toBe(-1);
    expect(bladeAt(...at(20, 500), 0.8, 9, 400)).toBe(-1);
    expect(bladeAt(...at(FAN_START - 30, 300), 0.8, 9, 400)).toBe(-1);
    expect(bladeAt(...at(170, 300), 0.8, 9, 400)).toBe(-1);
    expect(bladeAt(0, -300, 0.8, 0, 400)).toBe(-1);
  });

  it("walks the blades with the arrow keys, Home and End", () => {
    expect(bladeForKey("ArrowRight", 3, 9)).toBe(4);
    expect(bladeForKey("ArrowDown", 8, 9)).toBe(8);
    expect(bladeForKey("ArrowLeft", 0, 9)).toBe(0);
    expect(bladeForKey("ArrowUp", 5, 9)).toBe(4);
    expect(bladeForKey("Home", 5, 9)).toBe(0);
    expect(bladeForKey("End", 2, 9)).toBe(8);
    expect(bladeForKey("Enter", 2, 9)).toBeNull();
  });
});
