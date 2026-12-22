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
