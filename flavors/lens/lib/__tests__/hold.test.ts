import {
  clampHold,
  hold,
  onGlass,
  onHold,
  OVERHANG,
  setHold,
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
