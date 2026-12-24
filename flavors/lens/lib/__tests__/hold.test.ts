import {
  clampHold,
  hold,
  liftClear,
  onGlass,
  onHold,
  OVERHANG,
  setHold,
  settleStep,
  THROW_MAX,
} from "@/flavors/lens/lib/scene/hold";
import { describe, expect, it, vi } from "vitest";

const bench = { width: 1000, height: 500 };
const glass = { width: 400, height: 300 };

describe("lens glass in hand", () => {
  it("lets the glass travel the bench, hanging a little past its edges", () => {
    expect(clampHold(50, -20, bench, glass)).toEqual({ x: 50, y: -20 });
    const far = clampHold(5000, -5000, bench, glass);
    expect(far.x).toBeCloseTo(300 + 400 * OVERHANG);
    expect(far.y).toBeCloseTo(-(100 + 300 * OVERHANG));
  });

  it("measures its room from the glass's home, not the bench's middle", () => {
    const lifted = clampHold(0, -5000, bench, glass, { x: 0, y: -60 });
    expect(lifted.y).toBeCloseTo(-(100 + 300 * OVERHANG) + 60);
  });

  it("hits only the oval of the glass", () => {
    expect(onGlass(0, 0, 400, 300)).toBe(true);
    expect(onGlass(199, 0, 400, 300)).toBe(true);
    expect(onGlass(0, 151, 400, 300)).toBe(false);
    expect(onGlass(150, 120, 400, 300)).toBe(false);
    expect(onGlass(0, 0, 0, 300)).toBe(false);
  });

  it("tells its readers when it moves, and only then", () => {
    const listener = vi.fn();
    const off = onHold(listener);
    setHold(10, 5, true);
    setHold(10, 5, true);
    expect(listener).toHaveBeenCalledTimes(1);
    expect(hold).toEqual({ x: 10, y: 5, held: true });
    off();
    setHold(0, 0, false);
    expect(listener).toHaveBeenCalledTimes(1);
  });
});

describe("lens glass keep-out", () => {
  const glass = { width: 200, height: 100 };
  const tray = { left: 300, right: 500, top: 400, bottom: 500 };

  it("lifts the glass's foot clear of a box under it", () => {
    const y = liftClear(400, 380, glass, [tray]);
    expect(y + 50).toBeLessThanOrEqual(400);
  });

  it("leaves it alone beside the box or well above it", () => {
    expect(liftClear(100, 380, glass, [tray])).toBe(380);
    expect(liftClear(400, 200, glass, [tray])).toBe(200);
  });

  it("lifts it out from under the box however far down it was carried", () => {
    expect(liftClear(400, 600, glass, [tray]) + 50).toBeLessThanOrEqual(400);
  });

  it("lets the oval's curve pass the box's corner", () => {
    // Overlapping only at the oval's side, the foot there is higher.
    const side = liftClear(205, 380, glass, [tray]);
    const middle = liftClear(400, 380, glass, [tray]);
    expect(side).toBeGreaterThan(middle);
  });
});

describe("lens glass settling home", () => {
  it("stops softly a little past home, then lands on it with no speed left", () => {
    const p = { x: 200, v: 0 };
    let least = Infinity;
    let frames = 0;
    while ((p.x !== 0 || p.v !== 0) && frames < 600) {
      settleStep(p, 0, 1 / 60);
      least = Math.min(least, p.x);
      frames++;
    }
    expect(p).toEqual({ x: 0, v: 0 });
    // A soft stop: past home by a few px, never a bounce across the bench.
    expect(least).toBeLessThan(0);
    expect(least).toBeGreaterThan(-20);
    expect(frames).toBeLessThan(120);
  });

  it("carries a throw on before it turns for home, and stays stable on long frames", () => {
    const p = { x: 0, v: THROW_MAX };
    settleStep(p, 0, 1 / 60);
    expect(p.x).toBeGreaterThan(0);
    for (let i = 0; i < 200; i++) settleStep(p, 0, 1 / 20);
    expect(p).toEqual({ x: 0, v: 0 });
  });
});
