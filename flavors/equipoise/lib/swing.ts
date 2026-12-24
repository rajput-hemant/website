/**
 * One damped swing: the motion every small object in the studio shares (the
 * scale's beam on Ask, a balance toy on Lab, a tube of the wind chime on
 * Now). A fixed 1/120 s step, at most 8 a frame, semi-implicit Euler, as in
 * the mobile's rig. Light damping while the swing is big enough to read,
 * critical once it is too small to see, then a snap to rest: everything
 * stops, so the frame loop that drives it can stop too.
 */

export const STEP = 1 / 120;
export const MAX_STEPS = 8;

/** Below this offset (rad) and speed (rad/s) a swing is too small to see. */
const QUIET = 0.02;
const QUIET_SPEED = 0.12;
/** Below these it is at rest, and snaps there. */
const STILL = 2e-3;
const STILL_SPEED = 0.01;
/** Stiffness and damping of a held swing following the hand. */
const HOLD_OMEGA = 16;

export type Swing = {
  angle: number;
  velocity: number;
  /** Where it hangs at rest. */
  rest: number;
  /** Natural angular frequency, rad/s. */
  omega: number;
  /** Damping ratio while the swing reads. */
  zeta: number;
  /** How far either side of rest it can go (a stop, not a spring). */
  limit: number;
  /** Where the hand holds it, or null when free. */
  hold: number | null;
};

export function makeSwing({
  rest = 0,
  omega,
  zeta,
  limit = Math.PI / 3,
}: {
  rest?: number;
  omega: number;
  zeta: number;
  limit?: number;
}): Swing {
  return { angle: rest, velocity: 0, rest, omega, zeta, limit, hold: null };
}

/** One fixed step. */
export function stepSwing(s: Swing, dt = STEP): void {
  if (s.hold !== null) {
    const off = s.angle - s.hold;
    s.velocity +=
      (-HOLD_OMEGA * HOLD_OMEGA * off - 2 * HOLD_OMEGA * s.velocity) * dt;
  } else {
    const off = s.angle - s.rest;
    const quiet = Math.abs(off) < QUIET && Math.abs(s.velocity) < QUIET_SPEED;
    const zeta = quiet ? 1 : s.zeta;
    s.velocity +=
      (-s.omega * s.omega * off - 2 * zeta * s.omega * s.velocity) * dt;
  }
  s.angle += s.velocity * dt;
  const lo = s.rest - s.limit;
  const hi = s.rest + s.limit;
  if (s.angle < lo || s.angle > hi) {
    s.angle = Math.min(hi, Math.max(lo, s.angle));
    s.velocity *= -0.3;
  }
}

/** True once the swing is free and too small to see; it is then snapped to rest. */
export function settle(s: Swing): boolean {
  if (s.hold !== null) return false;
  if (
    Math.abs(s.angle - s.rest) < STILL &&
    Math.abs(s.velocity) < STILL_SPEED
  ) {
    s.angle = s.rest;
    s.velocity = 0;
    return true;
  }
  return false;
}

/** Straight to rest, for motion off. */
export function still(s: Swing): void {
  s.hold = null;
  s.angle = s.rest;
  s.velocity = 0;
}

/**
 * How many fixed steps `elapsed` seconds buy, with what is left over carried
 * to the next frame. A long frame (a background tab) is cut to 8 steps and
 * its remainder dropped, so the motion slows rather than jumps.
 */
export function stepsFor(
  carry: number,
  elapsed: number
): { steps: number; carry: number } {
  const total = carry + Math.max(0, elapsed);
  const steps = Math.floor(total / STEP);
  if (steps > MAX_STEPS) return { steps: MAX_STEPS, carry: 0 };
  return { steps, carry: total - steps * STEP };
}
