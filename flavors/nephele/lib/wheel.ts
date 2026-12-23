/**
 * The register wheel (About): a volvelle, the paper wheel an observer
 * turned to read a chart. The groups of the register are printed round a
 * disc, one to a sector; a fixed cover with a window shows the sector
 * turned to the top. Pure, so the server draws the wheel and the page's
 * binder turns it by the same numbers.
 */

/** The angle of one sector, degrees. */
export const sectorOf = (count: number) => 360 / Math.max(1, count);

/** The group a turn brings to the window (turning the disc anticlockwise brings the next). */
export function groupAt(turn: number, count: number): number {
  const n = Math.max(1, Math.floor(count));
  const k = Math.round(-turn / sectorOf(n));
  return ((k % n) + n) % n;
}

/**
 * The turn that brings a group to the window, as near as can be to where
 * the disc stands now: the wheel goes the short way round, never back
 * through every group.
 */
export function turnTo(group: number, count: number, from = 0): number {
  const n = Math.max(1, Math.floor(count));
  const step = sectorOf(n);
  const g = ((Math.round(group) % n) + n) % n;
  const base = 0 - g * step;
  const laps = Math.round((from - base) / 360);
  return base + laps * 360;
}

/** The turn of the disc nearest `turn` that sets a sector square in the window. */
export const snap = (turn: number, count: number) =>
  turnTo(groupAt(turn, count), count, turn);

/**
 * The change in the pointer's angle about the wheel's centre between two
 * readings, degrees, the short way round (so a drag across the top never
 * jumps a whole turn).
 */
export function angleDelta(from: number, to: number): number {
  let d = to - from;
  while (d > 180) d -= 360;
  while (d < -180) d += 360;
  return d;
}

/** A point's angle about a centre, degrees clockwise from the top. */
export const angleOf = (dx: number, dy: number) =>
  (Math.atan2(dx, -dy) * 180) / Math.PI;
