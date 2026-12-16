import { describe, expect, it } from "vitest";

import {
  approach,
  clamp,
  clamp01,
  damp,
  dampKey,
  DEG,
  spring,
  type Spring,
} from "../math";

describe("clamp", () => {
  it("holds a value inside its bounds", () => {
    expect(clamp(-2, -1, 1)).toBe(-1);
    expect(clamp(0.25, -1, 1)).toBe(0.25);
    expect(clamp(3, -1, 1)).toBe(1);
    expect(clamp(-1, -1, 1)).toBe(-1);
    expect(clamp(1, -1, 1)).toBe(1);
  });

  it("clamp01 is clamp to 0..1", () => {
    for (const v of [-0.5, 0, 0.3, 1, 1.7]) {
      expect(clamp01(v)).toBe(clamp(v, 0, 1));
    }
  });
});

describe("DEG", () => {
  it("turns degrees into radians", () => {
    expect(180 * DEG).toBe(Math.PI);
  });
});

describe("damp", () => {
  it("does not move at dt 0", () => {
    expect(damp(2, 10, 0.14, 0)).toBe(2);
  });

  it("closes `rate` of the gap in one 60th of a second", () => {
    expect(damp(0, 1, 0.14, 1 / 60)).toBeCloseTo(0.14, 12);
    expect(damp(10, 0, 0.5, 1 / 60)).toBeCloseTo(5, 12);
  });

  it("matches the per-edition expression it replaced", () => {
    const value = 0.3;
    const target = 1.25;
    const rate = 0.07;
    const dt = 0.0213;
    expect(damp(value, target, rate, dt)).toBe(
      value + (target - value) * (1 - Math.pow(1 - rate, dt * 60))
    );
  });

  it("dampKey moves in place and snaps within eps", () => {
    const s = { a: 0 };
    expect(dampKey(s, "a", 1, 0.14, 1 / 60)).toBe(true);
    expect(s.a).toBeCloseTo(0.14, 12);
    s.a = 1 - 5e-5;
    expect(dampKey(s, "a", 1, 0.14, 1 / 60)).toBe(false);
    expect(s.a).toBe(1);
    s.a = 1 - 3e-4;
    expect(dampKey(s, "a", 1, 0.14, 1 / 60, 5e-4)).toBe(false);
    expect(s.a).toBe(1);
  });
});

describe("spring", () => {
  it("settles on the target within 1e-3", () => {
    const s: Spring = { x: 0, v: 0 };
    let frames = 0;
    while (spring(s, 1, 1 / 60) && frames < 600) frames++;
    expect(frames).toBeLessThan(60);
    expect(s.x).toBe(1);
    expect(s.v).toBe(0);
  });

  it("rests at the target without moving", () => {
    const s: Spring = { x: 2, v: 0 };
    expect(spring(s, 2, 1 / 60)).toBe(false);
  });

  it("uses a looser epsilon when asked", () => {
    const tight: Spring = { x: 0, v: 0 };
    const loose: Spring = { x: 0, v: 0 };
    let a = 0;
    let b = 0;
    while (spring(tight, 1, 1 / 60) && a < 600) a++;
    while (spring(loose, 1, 1 / 60, 380, 32, 0.05) && b < 600) b++;
    expect(b).toBeLessThan(a);
  });
});

describe("approach", () => {
  it("steps toward the target and never past it", () => {
    expect(approach(0, 1, 0.25)).toBe(0.25);
    expect(approach(0.9, 1, 0.25)).toBe(1);
    expect(approach(1, 0, 0.25)).toBe(0.75);
    expect(approach(0.1, 0, 0.25)).toBe(0);
    expect(approach(0.5, 0.5, 0.25)).toBe(0.5);
  });
});
