/**
 * Turning the unit by hand: a drag off its controls orbits the camera a
 * little round it, within soft limits, and lets go with a short glide. The
 * offset rides on the page's pose and is dropped when the page or its view
 * changes. No three.js: the input binding writes it and the scene eases to
 * it, then sleeps.
 */

/** Pages where the unit is the subject, so turning it is worth a drag. */
export const ORBIT_ROUTES: ReadonlySet<string> = new Set(["projects", "about"]);

export const ORBIT = {
  /** The farthest the bearing turns either way, radians (about 40 degrees). */
  azimuth: 0.7,
  /** The farthest the camera rises or drops, radians. */
  elevation: 0.3,
  /** Radians per pixel of drag. */
  perPx: 0.0062,
  /** How far a release glides: this many ms of the hand's last speed. */
  glideMs: 140,
  /** How long the unit stays where the hand left it before it eases home, ms. */
  homeAfterMs: 1600,
  /**
   * How far past a limit the hand's ask is kept, as a multiple of the
   * limit. The soft limit is nearly flat out there, so anything further
   * would only be a dead zone the hand has to pay back before the unit
   * turns again.
   */
  reach: 1.5,
};

/** The lowest and highest the camera may stand with the offset added. */
export const ELEVATION_RANGE: readonly [number, number] = [0.12, 1.3];

/**
 * Past a limit the unit resists instead of stopping dead: near zero the
 * offset follows the hand, and it approaches the limit without passing it.
 */
export function softLimit(value: number, limit: number) {
  return limit * Math.tanh(value / limit);
}

/**
 * The orbit's state. `raw` is what the hand has asked for, held within
 * {@link ORBIT.reach} of the limits; `azimuth` and `elevation` are the
 * bounded offsets the scene eases to.
 */
export const orbit: {
  raw: { azimuth: number; elevation: number };
  azimuth: number;
  elevation: number;
  dragging: boolean;
  landed: Element | null;
} = {
  raw: { azimuth: 0, elevation: 0 },
  azimuth: 0,
  elevation: 0,
  dragging: false,
  /**
   * What the hand was over when it let go of a turn: a pointer that comes
   * to rest on a program's row there has not pointed at it, so the row
   * does not tune the unit until the pointer leaves it and comes back.
   */
  landed: null,
};

const within = (value: number, limit: number) => {
  const far = limit * ORBIT.reach;
  return Math.min(far, Math.max(-far, value));
};

export function orbitTo(azimuth: number, elevation: number) {
  orbit.raw.azimuth = within(azimuth, ORBIT.azimuth);
  orbit.raw.elevation = within(elevation, ORBIT.elevation);
  orbit.azimuth = softLimit(orbit.raw.azimuth, ORBIT.azimuth);
  orbit.elevation = softLimit(orbit.raw.elevation, ORBIT.elevation);
}

/**
 * A drag of `dx`, `dy` pixels from where the hand took hold. Right turns
 * the unit's face to the right (the camera goes left round it); down tips
 * its top towards the reader. Past the reach the hold slides with the
 * hand, so a drag back turns the unit at once, within the same gesture
 * as after it.
 */
export function orbitFrom(
  start: { azimuth: number; elevation: number },
  dx: number,
  dy: number
) {
  orbitTo(start.azimuth - dx * ORBIT.perPx, start.elevation + dy * ORBIT.perPx);
  start.azimuth = orbit.raw.azimuth + dx * ORBIT.perPx;
  start.elevation = orbit.raw.elevation - dy * ORBIT.perPx;
}

export function resetOrbit() {
  orbitTo(0, 0);
  orbit.dragging = false;
}
