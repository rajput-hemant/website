/**
 * The iris on Experience, as plain numbers: an iris diaphragm over a field
 * in which each role is one ring, the newest at the centre and each
 * earlier one a ring further out. Stopped right down only the newest
 * passes light; each stop opened lets the next earlier role in, until,
 * wide open, the whole career is in the beam. Every ring is a role's own
 * dates and nothing else. Nothing here touches the page.
 */

export type IrisRole = {
  id: string;
  company: string;
  /** Month index (year * 12 + month - 1) the role began. */
  start: number;
  /** Month index it ended, or none while it runs. */
  end?: number | undefined;
};

/** Newest first: the later start, then the later end (a running role last of all ends), then by name. */
export function byRecency<T extends IrisRole>(roles: readonly T[]): T[] {
  const endOf = (r: IrisRole) => r.end ?? Number.POSITIVE_INFINITY;
  return [...roles].sort(
    (a, b) =>
      b.start - a.start ||
      endOf(b) - endOf(a) ||
      a.company.localeCompare(b.company)
  );
}

/** The drawing: a 400 unit square, the field's centre in the middle. */
export const IRIS_BOX = 400;
export const IRIS_C = IRIS_BOX / 2;
/** The field stop's radius: the blades are clipped to it. */
export const FIELD = 166;
const INNER = 34;
const OUTER = 150;

/** The centre radius of each role's ring, newest (index 0) outward. */
export function ringRadii(count: number): number[] {
  if (count <= 0) return [];
  if (count === 1) return [INNER];
  return Array.from(
    { length: count },
    (_, i) => INNER + ((OUTER - INNER) * i) / (count - 1)
  );
}

/** Half the gap between rings: how far past a ring's centre the iris opens. */
export function ringHalf(count: number): number {
  return count > 1 ? (OUTER - INNER) / (count - 1) / 2 : 14;
}

/**
 * The iris's opening at stop `v` (0 is stopped down to the newest role,
 * `count - 1` wide open), in drawing units. Between whole stops (a drag
 * in progress) it opens smoothly from one ring to the next.
 */
export function openingAt(v: number, count: number): number {
  const radii = ringRadii(count);
  if (radii.length === 0) return 0;
  const half = ringHalf(count);
  const at = Math.max(0, Math.min(radii.length - 1, v));
  const lo = Math.floor(at);
  const hi = Math.min(radii.length - 1, lo + 1);
  const f = at - lo;
  const a = radii[lo] ?? INNER;
  const b = radii[hi] ?? a;
  return a + (b - a) * f + half;
}

/** The whole stop nearest `v`, held to the iris's travel. */
export function snapStop(v: number, count: number): number {
  return Math.max(0, Math.min(Math.max(0, count - 1), Math.round(v)));
}

/** The stop a press at distance `d` from the centre asks for: the ring it lands in. */
export function stopAtDistance(d: number, count: number): number {
  const radii = ringRadii(count);
  if (radii.length === 0) return 0;
  const half = ringHalf(count);
  const i = radii.findIndex((r) => d <= r + half);
  return i === -1 ? radii.length - 1 : i;
}

/**
 * How far the blades turn as the iris closes, in degrees: a real iris's
 * blades swing on their pins as they come in, so the opening turns too.
 */
export function bladeSwing(opening: number): number {
  const open = Math.max(0, Math.min(1, opening / FIELD));
  return (1 - open) * 46;
}

/** The roles that pass light at stop `stop`: the newest `stop + 1`. */
export function admitted<T>(newestFirst: readonly T[], stop: number): T[] {
  return newestFirst.slice(0, Math.max(0, Math.floor(stop)) + 1);
}

/** The month the light reaches back to at a stop: the earliest start among the roles it admits. */
export function reachesBack(
  newestFirst: readonly IrisRole[],
  stop: number
): number | null {
  const roles = admitted(newestFirst, stop);
  if (roles.length === 0) return null;
  return Math.min(...roles.map((r) => r.start));
}

/** "Stop 3 of 6": the iris as a slider says it, with the roles it lets in. */
export function sayStop(
  newestFirst: readonly IrisRole[],
  stop: number
): string {
  const n = newestFirst.length;
  if (n === 0) return "";
  const s = snapStop(stop, n);
  const roles = admitted(newestFirst, s).map((r) => r.company);
  const what = s === n - 1 ? "wide open" : s === 0 ? "stopped down" : "open";
  return `Stop ${s + 1} of ${n}, ${what}: ${roles.join(", ")}`;
}
