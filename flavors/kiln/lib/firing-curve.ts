/**
 * The firing curve on the About page: a kiln's temperature against time,
 * drawn from the career. Schooling is the bisque firing, a long low hold;
 * the working years are the glaze firing, where the heat counts the roles
 * in the kiln at once (one role 1080 °C, each more 80 °C hotter), so the
 * curve climbs when roles overlap and holds while the load stays the same.
 * The temperatures are a scale for the load, not a measure of anything
 * else, and the page says so.
 */

export type CurveRole = {
  id: string;
  company: string;
  title: string;
  /** Month indices (year * 12 + month - 1), `end` inclusive. */
  start: number;
  end: number;
};

export type CurveSchool = { id: string; label: string; year: number };

export const BISQUE = 950;
export const GLAZE_BASE = 1000;
export const GLAZE_STEP = 80;
/** The room the kiln stands in, before and after. */
export const ROOM = 20;

/** Temperature for a load of `n` roles at once. */
export const heatFor = (n: number) =>
  n > 0 ? GLAZE_BASE + GLAZE_STEP * n : ROOM;

export type CurveSegment = {
  /** Month index the segment starts (inclusive) and ends (exclusive). */
  from: number;
  to: number;
  temp: number;
  /** The roles in the kiln through the segment, oldest first. */
  roles: string[];
};

export type FiringCurve = {
  /** The bisque, from the first school year to the last, or null with none. */
  bisque: { from: number; to: number; schools: CurveSchool[] } | null;
  /** The glaze firing, month by month, merged into holds. */
  holds: CurveSegment[];
  /** First and last month of the glaze firing (exclusive end). */
  from: number;
  to: number;
  peak: number;
};

/** How many roles were running in month `m`. */
export const loadAt = (roles: readonly CurveRole[], m: number) =>
  roles.reduce((n, r) => n + (m >= r.start && m <= r.end ? 1 : 0), 0);

/**
 * The curve: the bisque span from the schooling, and the glaze firing as
 * holds, each a run of months with the same roles in the kiln.
 */
export function firingCurve(
  roles: readonly CurveRole[],
  schools: readonly CurveSchool[]
): FiringCurve {
  const sorted = [...roles].sort((a, b) => a.start - b.start || a.end - b.end);
  const from = sorted.length ? Math.min(...sorted.map((r) => r.start)) : 0;
  const to = sorted.length ? Math.max(...sorted.map((r) => r.end)) + 1 : 0;
  const holds: CurveSegment[] = [];
  for (let m = from; m < to; m++) {
    const inKiln = sorted.filter((r) => m >= r.start && m <= r.end);
    const ids = inKiln.map((r) => r.id);
    const last = holds[holds.length - 1];
    if (last && last.to === m && last.roles.join("|") === ids.join("|")) {
      last.to = m + 1;
    } else {
      holds.push({ from: m, to: m + 1, temp: heatFor(ids.length), roles: ids });
    }
  }
  const years = schools.map((s) => s.year);
  const bisque = schools.length
    ? {
        from: Math.min(...years) * 12,
        to: Math.min(from || Infinity, (Math.max(...years) + 1) * 12),
        schools: [...schools].sort((a, b) => a.year - b.year),
      }
    : null;
  return {
    bisque,
    holds,
    from,
    to,
    peak: Math.max(BISQUE, ...holds.map((h) => h.temp)),
  };
}

/** The hold that covers month `m`, if any. */
export function holdAt(curve: FiringCurve, m: number): CurveSegment | null {
  return curve.holds.find((h) => m >= h.from && m < h.to) ?? null;
}

/** "Cone 6" and the like for a temperature, by the usual Orton chart, roughly. */
export function coneFor(temp: number): string | null {
  if (temp >= 1280) return "Cone 10";
  if (temp >= 1220) return "Cone 6";
  if (temp >= 1160) return "Cone 4";
  if (temp >= 1060) return "Cone 04";
  if (temp >= 990) return "Cone 06";
  if (temp >= 900) return "Cone 08";
  return null;
}

/**
 * The month under a point on the chart: `x` across the glaze firing's
 * columns, from `left` to `right` (any units, the same as `x`), each month
 * one column. Left of the firing (the bisque, the break) reads its first
 * month, right of it its last; the cursor stands in the middle of a column.
 */
export function monthAt(
  x: number,
  left: number,
  right: number,
  from: number,
  to: number
): number {
  const last = Math.max(from, to - 1);
  const months = Math.max(1, to - from);
  const span = right - left;
  if (!(span > 0)) return last;
  const m = Math.floor(from + ((x - left) / span) * months);
  return Math.min(last, Math.max(from, m));
}
