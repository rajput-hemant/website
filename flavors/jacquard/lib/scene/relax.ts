/**
 * The cloth's relaxation: how the hem answers when the cloth is moved, and
 * how it comes back to rest. No three.js here, so it is tested on its own.
 *
 * The cloth hangs from a rigid rod and turns with it about the vertical, so
 * its lower part lags by inertia: turning the rod (the route's pose or a
 * drag) twists the hem behind the turn, and when the rod stops the hem
 * overshoots and twists back, a torsion pendulum. A cloth that has just
 * dropped off the loom (a re-weave) bounces on its own weight. Each is a
 * spring with damping, integrated semi-implicitly with a fixed sub-step, so
 * it is stable at any frame time the clock hands it and settles exactly to
 * rest, at which point the clock may sleep. No allocation per frame: the
 * state is mutated in place.
 */
export type Relax = {
  /** The hem's twist behind the rod, radians (the rod's own turn is 0). */
  swing: number;
  swingV: number;
  /** Hem stretch along the cloth, as a fraction of its height. */
  sag: number;
  sagV: number;
  /** The turn the cloth last saw, and its speed, to find the turn's acceleration. */
  yaw: number;
  yawV: number;
};

/** About 1.1 swings a second, a cotton cloth of this size on a rod. */
const SWING_K = 48;
/** Damping ratio 0.3: a visible swing back and a smaller one, then still. */
const SWING_C = 2 * 0.3 * Math.sqrt(SWING_K);
/** The hem's inertia against the rod's angular acceleration (rad/s^2). */
const SWING_GAIN = 0.5;
const SWING_MAX = 0.35;

/** The bounce of a freshly dropped cloth: quicker and more damped. */
const SAG_K = 110;
const SAG_C = 2 * 0.35 * Math.sqrt(SAG_K);
const SAG_MAX = 0.06;

/** Sub-step for the integration, seconds. */
const STEP = 1 / 120;
/** Below this the cloth is at rest. */
export const REST_EPS = 1e-4;

export function relaxed(yaw = 0): Relax {
  return { swing: 0, swingV: 0, sag: 0, sagV: 0, yaw, yawV: 0 };
}

/** A cloth just come off the loom drops and bounces on its own weight. */
export function drop(state: Relax, strength = 1) {
  state.sagV += 0.3 * strength;
}

/**
 * Advances the cloth by `dt` seconds while the rod has turned to `yaw`.
 * Returns whether it is still moving (so the frame loop keeps the clock
 * awake); once it settles, every value is exactly at rest.
 */
export function relax(state: Relax, yaw: number, dt: number): boolean {
  if (dt <= 0) return !atRest(state);
  // A turn that wraps by a whole revolution (the inspect keeps its yaw in
  // range) is no turn at all.
  const yawV = wrap(yaw - state.yaw) / dt;
  const accel = (yawV - state.yawV) / dt;
  state.yaw = yaw;
  state.yawV = yawV;
  // The turn's push, spread over this frame's sub-steps.
  const push = clamp(-accel * SWING_GAIN, -60, 60);
  let left = Math.min(dt, 0.1);
  while (left > 1e-9) {
    const h = Math.min(STEP, left);
    left -= h;
    state.swingV += (push - SWING_K * state.swing - SWING_C * state.swingV) * h;
    state.swing = clamp(state.swing + state.swingV * h, -SWING_MAX, SWING_MAX);
    state.sagV += (-SAG_K * state.sag - SAG_C * state.sagV) * h;
    state.sag = clamp(state.sag + state.sagV * h, -SAG_MAX, SAG_MAX);
  }
  if (Math.abs(yawV) < REST_EPS && atRest(state)) {
    state.swing = 0;
    state.swingV = 0;
    state.sag = 0;
    state.sagV = 0;
    state.yawV = 0;
    return false;
  }
  return true;
}

/** Puts the cloth at rest under a rod at `yaw`, for reduced motion. */
export function still(state: Relax, yaw: number) {
  state.swing = 0;
  state.swingV = 0;
  state.sag = 0;
  state.sagV = 0;
  state.yaw = yaw;
  state.yawV = 0;
}

function atRest(state: Relax): boolean {
  return (
    Math.abs(state.swing) < REST_EPS &&
    Math.abs(state.swingV) < REST_EPS &&
    Math.abs(state.sag) < REST_EPS &&
    Math.abs(state.sagV) < REST_EPS
  );
}

const TAU = Math.PI * 2;
const wrap = (d: number) => d - Math.round(d / TAU) * TAU;

const clamp = (v: number, lo: number, hi: number) =>
  v < lo ? lo : v > hi ? hi : v;
