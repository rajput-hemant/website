import { afterEach, describe, expect, it } from "vitest";

import {
  ORBIT,
  orbit,
  orbitFrom,
  orbitTo,
  resetOrbit,
  softLimit,
} from "../scene/orbit";

afterEach(resetOrbit);

describe("orbit", () => {
  it("follows the hand near rest and never passes its limits", () => {
    expect(softLimit(0.01, 1)).toBeCloseTo(0.01, 4);
    expect(softLimit(50, 0.7)).toBeLessThanOrEqual(0.7);
    expect(softLimit(-50, 0.7)).toBeGreaterThanOrEqual(-0.7);
    orbitTo(100, -100);
    expect(Math.abs(orbit.azimuth)).toBeLessThanOrEqual(ORBIT.azimuth);
    expect(Math.abs(orbit.elevation)).toBeLessThanOrEqual(ORBIT.elevation);
  });

  it("turns the face right for a drag right, and tips the top up for a drag down", () => {
    orbitFrom({ azimuth: 0, elevation: 0 }, 40, 30);
    expect(orbit.azimuth).toBeLessThan(0);
    expect(orbit.elevation).toBeGreaterThan(0);
    // The next drag picks up where the hand left the unit.
    const held = { ...orbit.raw };
    orbitFrom(held, 0, 0);
    expect(orbit.raw).toEqual(held);
  });

  it("goes back to the pose when reset", () => {
    orbitTo(0.4, 0.2);
    orbit.dragging = true;
    resetOrbit();
    expect(orbit).toMatchObject({ azimuth: 0, elevation: 0, dragging: false });
  });
});
