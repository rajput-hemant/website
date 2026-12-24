import {
  displacement,
  grainAt,
  modeFor,
  modeText,
  notchesFor,
  settle,
  SETTLE_SECONDS,
  strew,
} from "@/flavors/ringdown/lib/harmonograph/chladni";
import { describe, expect, it } from "vitest";

describe("the Chladni plate", () => {
  it("gives every name its own mode, always the same", () => {
    for (const name of ["WebGL", "GLSL", "Typography", "", "ψ"]) {
      const a = modeFor(name);
      expect(modeFor(name)).toEqual(a);
      expect(a.m).toBeGreaterThanOrEqual(1);
      expect(a.m).toBeLessThanOrEqual(4);
      expect(a.n).toBeGreaterThan(a.m);
      expect(a.n).toBeLessThanOrEqual(a.m + 3);
    }
    expect(modeText({ m: 2, n: 4, sign: 1 })).toBe("(2, 4)");
  });

  it("puts a notch on the rim for each piece of apparatus, once", () => {
    const notches = notchesFor([
      { tags: ["WebGL", "GLSL"] },
      { tags: ["GLSL", " Typography ", ""] },
    ]);
    expect(notches.map((n) => n.name)).toEqual(["WebGL", "GLSL", "Typography"]);
    expect(notches.map((n) => n.used)).toEqual([[1], [1, 2], [2]]);
    expect(notches.map((n) => n.at)).toEqual([1 / 6, 0.5, 5 / 6]);
    expect(notchesFor([])).toEqual([]);
  });

  it("brings the sand to the lines that stand still, on the plate", () => {
    const mode = modeFor("GLSL");
    const from = strew(1200);
    const to = new Float32Array(from.length);
    settle(mode, from, to);
    let still = 0;
    for (let i = 0; i < to.length / 2; i++) {
      const x = to[i * 2] ?? -1;
      const y = to[i * 2 + 1] ?? -1;
      expect(x).toBeGreaterThan(0);
      expect(x).toBeLessThan(1);
      expect(y).toBeGreaterThan(0);
      expect(y).toBeLessThan(1);
      if (Math.abs(displacement(mode, x, y)) < 0.15) still++;
    }
    // Strewn, about a tenth lies near a line; settled, nearly all of it.
    expect(still / (to.length / 2)).toBeGreaterThan(0.9);
    let before = 0;
    for (let i = 0; i < from.length / 2; i++) {
      if (
        Math.abs(displacement(mode, from[i * 2] ?? 0, from[i * 2 + 1] ?? 0)) <
        0.15
      )
        before++;
    }
    expect(before / (from.length / 2)).toBeLessThan(0.3);
    // The same strewing settles the same way.
    const again = new Float32Array(from.length);
    settle(mode, from, again);
    expect(again).toEqual(to);
  });

  it("throws a grain up and brings it down on its line, arriving still", () => {
    const out = [0, 0];
    const a: [number, number] = [0.2, 0.3];
    const thrown: [number, number] = [0.9, 0.1];
    const b: [number, number] = [0.6, 0.7];
    grainAt(a, thrown, b, 0, 0.4, 1, out);
    expect(out[0]).toBeCloseTo(0.2, 1);
    expect(out[1]).toBeCloseTo(0.3, 1);
    // Half way it has been thrown toward its strewn place.
    grainAt(a, thrown, b, SETTLE_SECONDS * 0.2, 0.4, 1, out);
    expect(out[0] ?? 0).toBeGreaterThan(0.45);
    grainAt(a, thrown, b, SETTLE_SECONDS, 0.4, 1, out);
    expect(out[0]).toBeCloseTo(0.6, 6);
    expect(out[1]).toBeCloseTo(0.7, 6);
    grainAt(a, thrown, b, SETTLE_SECONDS * 4, 0.4, 0, out);
    expect(out[0]).toBeCloseTo(0.6, 6);
  });
});
