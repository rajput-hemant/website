import { Vector2 } from "three";
import { describe, expect, it } from "vitest";

import { Lamp } from "../relief";

describe("the raking lamp", () => {
  it("rests at the upper left and asks for no frame there", () => {
    const uniform = { value: new Vector2(-0.74, 0.67) };
    const lamp = new Lamp(uniform);
    expect(lamp.step(1 / 60, { x: 0, y: 0, inside: false })).toBe(false);
    expect(uniform.value.x).toBeLessThan(0);
    expect(uniform.value.y).toBeGreaterThan(0);
  });

  it("swings round to the pointer's side, then settles", () => {
    const uniform = { value: new Vector2() };
    const lamp = new Lamp(uniform);
    const pointer = { x: 1, y: -0.35, inside: true };
    let moving = true;
    let frames = 0;
    while (moving && frames < 600) {
      moving = lamp.step(1 / 60, pointer);
      frames += 1;
    }
    expect(moving).toBe(false);
    // Now lit from the right, level with the pointer.
    expect(uniform.value.x).toBeCloseTo(1, 3);
    expect(uniform.value.y).toBeCloseTo(0, 3);
  });
});
