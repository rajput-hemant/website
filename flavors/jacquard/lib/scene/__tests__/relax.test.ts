import {
  drop,
  relax,
  relaxed,
  REST_EPS,
  still,
} from "@/flavors/jacquard/lib/scene/relax";
import { describe, expect, it } from "vitest";

/** Runs the cloth at a steady frame time until it rests; the frames it took. */
function settle(
  state: ReturnType<typeof relaxed>,
  yawAt: (t: number) => number,
  dt: number,
  limit = 2000
) {
  let t = 0;
  for (let frame = 1; frame <= limit; frame++) {
    t += dt;
    if (!relax(state, yawAt(t), dt)) return frame;
  }
  return Infinity;
}

describe("relax", () => {
  it("is at rest when nothing moves, so the clock can sleep", () => {
    const state = relaxed(0.3);
    expect(relax(state, 0.3, 1 / 60)).toBe(false);
    expect(state).toEqual(relaxed(0.3));
  });

  it("twists the hem behind a turn and swings back to exact rest", () => {
    const state = relaxed(0);
    let peak = 0;
    // A quick quarter turn over a fifth of a second, then the rod stops.
    const yawAt = (t: number) => Math.min(1, t / 0.2) * (Math.PI / 4);
    for (let i = 0; i < 12; i++) {
      relax(state, yawAt((i + 1) / 60), 1 / 60);
      peak = Math.max(peak, Math.abs(state.swing));
    }
    expect(peak).toBeGreaterThan(0.02);
    expect(peak).toBeLessThanOrEqual(0.35);
    const frames = settle(state, () => Math.PI / 4, 1 / 60);
    expect(frames).toBeLessThan(60 * 8);
    expect(state.swing).toBe(0);
    expect(state.swingV).toBe(0);
  });

  it("lags against the turn's direction", () => {
    const state = relaxed(0);
    relax(state, 0.01, 1 / 60);
    relax(state, 0.04, 1 / 60);
    expect(state.swing).toBeLessThan(0);
  });

  it("bounces after a drop and settles", () => {
    const state = relaxed(0);
    drop(state);
    expect(relax(state, 0, 1 / 60)).toBe(true);
    expect(Math.abs(state.sag)).toBeGreaterThan(REST_EPS);
    expect(settle(state, () => 0, 1 / 60)).toBeLessThan(60 * 4);
    expect(state.sag).toBe(0);
  });

  it("is stable at the clock's longest frame and the same at any frame time", () => {
    const slow = relaxed(0);
    const fast = relaxed(0);
    drop(slow);
    drop(fast);
    for (let i = 0; i < 6; i++) relax(slow, 0, 1 / 20);
    for (let i = 0; i < 18; i++) relax(fast, 0, 1 / 60);
    expect(Number.isFinite(slow.sag)).toBe(true);
    expect(slow.sag).toBeCloseTo(fast.sag, 3);
  });

  it("takes a whole revolution's wrap as no turn", () => {
    const state = relaxed(0.2);
    expect(relax(state, 0.2 + Math.PI * 2, 1 / 60)).toBe(false);
    expect(relax(state, 0.2 - Math.PI * 2, 1 / 60)).toBe(false);
    expect(state.swing).toBe(0);
  });

  it("goes still at once for reduced motion", () => {
    const state = relaxed(0);
    drop(state);
    relax(state, 0.5, 1 / 60);
    still(state, 0.5);
    expect(relax(state, 0.5, 1 / 60)).toBe(false);
  });
});
