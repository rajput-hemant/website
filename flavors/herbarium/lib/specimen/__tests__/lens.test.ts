import {
  leafMark,
  lens,
  lensOffset,
  moveMark,
  onLens,
  onMark,
  resetLens,
  setLens,
  setMarkBlade,
  takePush,
} from "@/flavors/herbarium/lib/specimen/lens";
import { afterEach, describe, expect, it } from "vitest";

const base = {
  fullWidth: 2000,
  fullHeight: 2500,
  x: 100,
  y: 200,
  width: 800,
  height: 1000,
};

const out = () => ({ x: 0, y: 0, width: 0, height: 0 });

afterEach(() => {
  resetLens();
  takePush();
});

describe("lensOffset", () => {
  it("is the base frame with no zoom", () => {
    expect(
      lensOffset(base, { x: 0, y: 0, scale: 1, width: 400, height: 500 }, out())
    ).toEqual({ x: 100, y: 200, width: 800, height: 1000 });
  });

  it("shows the region the zoomed, panned plate shows", () => {
    // Zoomed 2x about the slot's centre: the middle half of the frame.
    const o = lensOffset(
      base,
      { x: -200, y: -250, scale: 2, width: 400, height: 500 },
      out()
    );
    expect(o).toEqual({ x: 300, y: 450, width: 400, height: 500 });
  });

  it("keeps the base frame for a lens with no size", () => {
    expect(
      lensOffset(base, { x: -10, y: 0, scale: 2, width: 0, height: 0 }, out())
    ).toEqual({ x: 100, y: 200, width: 800, height: 1000 });
  });
});

describe("setLens", () => {
  it("records the sideways push for the scene and tells listeners", () => {
    let told = 0;
    const off = onLens(() => (told += 1));
    setLens(0, 0, 2, 400, 500);
    setLens(-100, 0, 2, 400, 500);
    expect(takePush()).toBeCloseTo(-0.25);
    expect(takePush()).toBe(0);
    expect(told).toBe(2);
    expect(lens.rev).toBeGreaterThan(0);
    off();
  });
});

describe("the collector's mark", () => {
  it("tells its listeners only when the leaf has really moved", () => {
    let heard = 0;
    const off = onMark(() => {
      heard += 1;
    });
    setMarkBlade(3);
    expect(leafMark).toEqual({ blade: 3, dx: 0, dy: 0 });
    moveMark(4, -2);
    moveMark(4.001, -2.001);
    expect(heard).toBe(1);
    expect(leafMark.dx).toBe(4);
    // A new leaf starts where the plate draws it.
    setMarkBlade(-1);
    expect(leafMark).toEqual({ blade: -1, dx: 0, dy: 0 });
    expect(heard).toBe(2);
    off();
    moveMark(1, 1);
    expect(heard).toBe(2);
    moveMark(0, 0);
  });
});
