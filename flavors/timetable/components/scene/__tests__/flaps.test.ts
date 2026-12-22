import { Texture } from "three";
import { describe, expect, it } from "vitest";

import { createModules, turnModules } from "../flaps";

const rows = [{ n: 3, w: 0.3, h: 0.5, y: 0 }];

describe("flap module uploads", () => {
  it("uploads once, then only while a flap falls or lands", () => {
    const flaps = createModules(new Texture(), rows);
    expect(flaps.sync(0, 0.1)).toBe(true);
    // A pointer lean: nothing turns, nothing is uploaded.
    expect(flaps.sync(0.016, 0.1)).toBe(false);
    expect(flaps.sync(0.032, 0.1)).toBe(false);

    const [first] = flaps.modules;
    if (!first) throw new Error("no module");
    first.target = 2;
    turnModules(flaps.modules, 0.05, 0.1);
    expect(first.next).not.toBeNull();
    // Falling: every frame uploads the angle.
    expect(flaps.sync(0.05, 0.1)).toBe(true);
    expect(flaps.sync(0.07, 0.1)).toBe(true);

    let t = 0.07;
    while (first.cur !== first.target || first.next !== null) {
      t += 0.05;
      turnModules(flaps.modules, t, 0.1);
      flaps.sync(t, 0.1);
    }
    // Landed: the last frame wrote the resting glyphs, so the next is free.
    expect(flaps.sync(t + 0.016, 0.1)).toBe(false);
  });

  it("uploads a glyph placed directly, with motion off", () => {
    const flaps = createModules(new Texture(), rows);
    flaps.sync(0, 0.1);
    const [first] = flaps.modules;
    if (!first) throw new Error("no module");
    first.cur = 5;
    first.target = 5;
    expect(flaps.sync(0.016, 0.1)).toBe(true);
  });
});
