/**
 * The small numeric steps every edition's scene uses: clamping, frame-rate
 * independent damping, a fixed-step spring and a linear approach. Pure and
 * DOM-free, so posters, workers and tests can share them. Each caller keeps
 * its own rest epsilon and motion-off snap, passed in or wrapped locally.
 */

/** Degrees to radians. */
export const DEG = Math.PI / 180;

export const clamp = (v: number, min: number, max: number) =>
  Math.min(max, Math.max(min, v));

/** `v` held to 0..1. */
export const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

/**
 * `value` eased toward `target`, closing `rate` of the gap per 60th of a
 * second, so the motion is the same at any frame rate.
 */
export const damp = (value: number, target: number, rate: number, dt: number) =>
  value + (target - value) * (1 - Math.pow(1 - rate, dt * 60));

/**
 * Damps `state[key]` toward `target` in place (no object a frame) and snaps
 * once within `eps`; returns whether it still moves.
 */
export function dampKey<K extends string>(
  state: Record<K, number>,
  key: K,
  target: number,
  rate: number,
  dt: number,
  eps = 1e-4
) {
  const value = state[key];
  if (Math.abs(target - value) < eps) {
    state[key] = target;
    return false;
  }
  state[key] = damp(value, target, rate, dt);
  return true;
}

export type Spring = { x: number; v: number };

/**
 * A damped spring stepped at a fixed 1/120 s, so it settles the same at any
 * frame rate. Critically damped by default (stiffness 380, damping 32: about
 * 180 ms). Snaps once both speed and distance are within `eps`; returns
 * whether it still moves.
 */
export function spring(
  s: Spring,
  target: number,
  dt: number,
  k = 380,
  c = 32,
  eps = 1e-3
) {
  for (let t = dt; t > 0; t -= 1 / 120) {
    const h = Math.min(t, 1 / 120);
    s.v += (k * (target - s.x) - c * s.v) * h;
    s.x += s.v * h;
  }
  if (Math.abs(s.v) < eps && Math.abs(target - s.x) < eps) {
    s.x = target;
    s.v = 0;
    return false;
  }
  return true;
}

/** `v` moved toward `target` by at most `step`, never past it. */
export const approach = (v: number, target: number, step: number) =>
  target > v ? Math.min(target, v + step) : Math.max(target, v - step);
