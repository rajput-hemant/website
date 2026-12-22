/**
 * The edition's damped springs, stepped by real time. The constants were
 * tuned as one step a 60Hz frame (`v = (v + (target - x) * k) * damp`,
 * `x += v`); `springStep` integrates the same spring over `delta` seconds in
 * substeps of at most 1/120s, so it settles in the same time at 30, 60 or
 * 120Hz. `v` stays in units per 60Hz frame, so callers that read it as a
 * speed keep working.
 */
export type Spring = { x: number; v: number };

/** The longest frame a spring integrates; a stalled tab never overshoots. */
const MAX_DELTA = 0.1;
const SUBSTEPS_PER_SECOND = 60;

export function springStep(
  s: Spring,
  target: number,
  k: number,
  damp: number,
  delta: number
) {
  const dt = Math.min(Math.max(delta, 0), MAX_DELTA);
  const n = Math.max(1, Math.ceil(dt * SUBSTEPS_PER_SECOND - 1e-6));
  // Frames per substep: 1 at 60Hz with one substep reproduces the tuning.
  const h = (dt * 60) / n;
  const stiffness = k * damp;
  const friction = 1 - damp;
  for (let i = 0; i < n; i++) {
    s.v += ((target - s.x) * stiffness - s.v * friction) * h;
    s.x += s.v * h;
  }
}

/** Seconds of easing toward a target at rate `k` per 60Hz frame. */
export const easeFactor = (k: number, delta: number) =>
  1 - Math.pow(1 - k, Math.min(Math.max(delta, 0), MAX_DELTA) * 60);
