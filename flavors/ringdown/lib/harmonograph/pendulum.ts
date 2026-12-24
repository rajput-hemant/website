/**
 * The tuning pendulum on the About page: a bob that slides along a rod,
 * set at one of the notches, one notch for each group of skills. The
 * lower the bob, the longer the pendulum and the slower its swing.
 */

/** Standard gravity, m/s². */
const G = 9.80665;

/** The rod's shortest and longest working lengths, in metres. */
export const LENGTH_MIN = 0.25;
export const LENGTH_MAX = 1;

/** The working length at notch `i` of `count`, evenly down the rod. */
export function notchLength(i: number, count: number): number {
  if (count <= 1) return (LENGTH_MIN + LENGTH_MAX) / 2;
  const k = Math.min(1, Math.max(0, i / (count - 1)));
  return LENGTH_MIN + k * (LENGTH_MAX - LENGTH_MIN);
}

/** A simple pendulum's period for a length in metres, in seconds. */
export const period = (length: number) =>
  2 * Math.PI * Math.sqrt(Math.max(0, length) / G);

/** Where the bob hangs on the drawn rod, 0 at the pivot to 1 at the foot. */
export function bobAt(length: number): number {
  return 0.18 + ((length - LENGTH_MIN) / (LENGTH_MAX - LENGTH_MIN)) * 0.74;
}

/** "1.42 s". */
export const periodText = (seconds: number) => `${seconds.toFixed(2)} s`;

/** "0.62 m". */
export const lengthText = (metres: number) => `${metres.toFixed(2)} m`;

/**
 * The swing after a retuning, as the drawn pendulum makes it: out to 6
 * degrees in a quarter period, then dying away over four periods, peak by
 * peak (one peak every half period). The same peaks as the poster's CSS
 * swing (styles.css, rd-swing-a), so the live pendulum and the poster's
 * swing agree; `dir` is 1 for the first retuning's way, -1 for the next.
 */
export const SWING_PEAKS: readonly number[] = [
  6, 5, 3.9, 3, 2.2, 1.5, 0.9, 0.4, 0,
];

/** How many periods the swing lasts. */
export const SWING_PERIODS = 4;

/** The swing's angle in degrees, `seconds` after it began. */
export function swingAngle(
  seconds: number,
  periodSeconds: number,
  dir: 1 | -1 = 1
): number {
  if (seconds <= 0 || periodSeconds <= 0) return 0;
  const phase = seconds / periodSeconds;
  if (phase >= SWING_PERIODS) return 0;
  // Peaks stand at a quarter period and every half period after it.
  const k = (phase - 0.25) * 2;
  const last = SWING_PEAKS.length - 1;
  const at = Math.max(0, Math.min(last, k));
  const i = Math.floor(at);
  const a = SWING_PEAKS[i] ?? 0;
  const b = SWING_PEAKS[Math.min(last, i + 1)] ?? 0;
  const peak = k < 0 ? (SWING_PEAKS[0] ?? 0) : a + (b - a) * (at - i);
  return dir * peak * Math.sin(phase * 2 * Math.PI);
}

/**
 * The pendulum's setting, written by the About page's tuning control and
 * read by the live scene: where the bob hangs (0 at the pivot to 1 at the
 * rod's foot, as `bobAt`), the period, and a count bumped by each
 * retuning, which starts a swing. `held` while a hand moves the bob.
 */
export type Tuning = {
  bob: number;
  period: number;
  swing: number;
  held: boolean;
};

let tuning: Tuning | null = null;
const listeners = new Set<() => void>();

export const tuningNow = () => tuning;

export function setTuning(next: Tuning | null) {
  if (
    next === tuning ||
    (next &&
      tuning &&
      next.bob === tuning.bob &&
      next.period === tuning.period &&
      next.swing === tuning.swing &&
      next.held === tuning.held)
  )
    return;
  tuning = next;
  for (const listener of listeners) listener();
}

export function onTuning(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/**
 * Where the live scene drew the bob's centre, in CSS pixels from the
 * pivot's place on the page (the stage's middle, 2rem below its top), and
 * the rod's lean on screen in degrees (clockwise, as CSS turns). Written
 * by the scene on each frame it draws the pendulum, read by the page so
 * the bob's grip and focus ring sit on the drawn bob through a swing (the
 * drawing is seen a little from above and the right, so it is not the
 * page's flat swing). One object, rewritten in place: nothing allocates.
 */
export type DrawnBob = { x: number; y: number; lean: number };

const drawnBob: DrawnBob = { x: 0, y: 0, lean: 0 };
let drawnSet = false;
const drawnListeners = new Set<(bob: Readonly<DrawnBob>) => void>();

export function setDrawnBob(x: number, y: number, lean: number) {
  if (
    drawnSet &&
    Math.abs(x - drawnBob.x) < 0.05 &&
    Math.abs(y - drawnBob.y) < 0.05 &&
    Math.abs(lean - drawnBob.lean) < 0.01
  )
    return;
  drawnSet = true;
  drawnBob.x = x;
  drawnBob.y = y;
  drawnBob.lean = lean;
  for (const listener of drawnListeners) listener(drawnBob);
}

/** The last drawn bob, or null before the scene has drawn one. */
export const drawnBobNow = (): Readonly<DrawnBob> | null =>
  drawnSet ? drawnBob : null;

/** Forgets the drawn bob (the scene left the pendulum). */
export function clearDrawnBob() {
  drawnSet = false;
}

export function onDrawnBob(listener: (bob: Readonly<DrawnBob>) => void) {
  drawnListeners.add(listener);
  return () => {
    drawnListeners.delete(listener);
  };
}

/**
 * The reader's pointer across the pendulum's stage, -1 at its left edge to
 * 1 at its right, 0 when it is away: the live scene turns its view a few
 * degrees after it (`LEAN_DEG` at an edge), so the bracket and the shadow
 * on the card shift against the rod as they would to a moving eye. Written
 * by the page on a fine pointer's moves, read by the scene.
 */
export const LEAN_DEG = 7;

let lean = 0;
const leanListeners = new Set<() => void>();

export const leanNow = () => lean;

export function setLean(x: number) {
  const next = Number.isFinite(x) ? Math.min(1, Math.max(-1, x)) : 0;
  if (Math.abs(next - lean) < 0.005 && next !== 0) return;
  if (next === lean) return;
  lean = next;
  for (const listener of leanListeners) listener();
}

export function onLean(listener: () => void) {
  leanListeners.add(listener);
  return () => {
    leanListeners.delete(listener);
  };
}
