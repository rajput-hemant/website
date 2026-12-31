/**
 * The objects on the biography wall, in the cases and in the atrium, as
 * plain numbers and words: how the revolving case turns, where the
 * docent's marker stands on the chronology and which roles it finds
 * open, and how the registrar's card index riffles. Nothing here touches
 * the page, so it is tested alone.
 */

/* The revolving case (About). */

/**
 * The bays round a case of `n` faces: never fewer than eight, so a face
 * either side of the front stands at 45 degrees, open enough to read,
 * not edge-on as on a pentagon. Bays past the last face stand empty, at
 * the back, as frosted glass.
 */
export const caseBays = (n: number) =>
  n < 2 ? Math.max(0, n) : Math.max(n, 8);

/** Degrees between two faces of a case with `n` faces. */
export const faceStep = (n: number) => 360 / Math.max(1, n);

/**
 * How far each face stands from the case's axis, in face widths: the
 * apothem of a regular polygon. Two faces stand back to back.
 */
export const faceDepth = (n: number) =>
  n < 2 ? 0 : n === 2 ? 0.02 : 0.5 / Math.tan(Math.PI / n);

const mod = (a: number, n: number) => ((a % n) + n) % n;

/** The face that stands in front at a turn of `angle` degrees (a turn of -step brings face 1 round). */
export function faceAt(angle: number, n: number): number {
  if (n < 2) return 0;
  return mod(Math.round(-angle / faceStep(n)), n);
}

/** The turn nearest `angle` at which face `index` stands in front: the short way round. */
export function turnTo(angle: number, index: number, n: number): number {
  if (n < 2) return 0;
  const step = faceStep(n);
  const now = Math.round(-angle / step);
  const delta = mod(index - mod(now, n) + n / 2, n) - n / 2;
  return -(now + Math.round(delta)) * step;
}

/** The turn after a sideways drag of `dx` px across a face `width` px wide: one face a face width. */
export const dragTurn = (base: number, dx: number, width: number, n: number) =>
  n < 2 || width <= 0 ? base : base + (dx / width) * faceStep(n);

/** A turn let go between faces settles on the nearest face. */
export const settleTurn = (angle: number, n: number) =>
  n < 2 ? 0 : Math.round(angle / faceStep(n)) * faceStep(n);

/**
 * A turn let go in a case of `bays` bays, `filled` of them holding a face,
 * after a drag that began at the turn `from`. A drag past a third of a
 * face goes on at least one bay its own way, so a light pull is never a
 * dead one. A turn that would leave an empty bay in front carries on the
 * way it was going, round the back to the face at the other end: a pull
 * past the first face brings the last one round, and the case never rests
 * on an empty bay. With no `from` (or no travel) it takes the nearest
 * face, the first or the last.
 */
export function settleFilled(
  angle: number,
  filled: number,
  bays: number,
  from: number = angle
) {
  if (bays < 2 || filled < 1) return 0;
  const step = faceStep(bays);
  const travel = angle - from;
  const dir = Math.sign(travel);
  let settled = settleTurn(angle, bays);
  if (
    dir !== 0 &&
    Math.abs(travel) >= step / 3 &&
    settled === settleTurn(from, bays)
  ) {
    settled += dir * step;
  }
  const at = faceAt(settled, bays);
  // (+ 0 so a turn back to the start reads 0, not -0.)
  if (at < filled) return settled + 0;
  if (dir !== 0) {
    // A turn the positive way brings lower bays round: the last face is
    // next; the other way the first face comes round past the back.
    const steps = dir > 0 ? at - (filled - 1) : bays - at;
    return settled + dir * steps * step;
  }
  const toFirst = turnTo(settled, 0, bays);
  const toLast = turnTo(settled, filled - 1, bays);
  return Math.abs(toFirst - settled) <= Math.abs(toLast - settled)
    ? toFirst
    : toLast;
}

/* The docent's marker (Work). */

/** An ISO date's month as one number (`year * 12 + month - 1`). */
export const monthOf = (iso: string) => {
  const [y = "0", m = "1"] = iso.split("-");
  return Number(y) * 12 + Number(m) - 1;
};

const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

/** "June 2025". */
export const monthName = (m: number) =>
  `${MONTHS[mod(m, 12)] ?? ""} ${Math.floor(m / 12)}`;

export type MarkerRole = {
  id: string;
  company: string;
  title: string;
  /** First and last month on the wall, both counted. */
  from: number;
  to: number;
};

export type Span = { start: number; end: number };

/** The chronology's span and its roles in months, measured to `today` as `hangPlan` measures them. */
export function markerPlan(
  experience: readonly {
    id: string;
    company: string;
    title: string;
    startDate: string;
    endDate?: string | undefined;
  }[],
  today: Date
): Span & { roles: MarkerRole[] } {
  const end = today.getFullYear() * 12 + today.getMonth();
  const roles = experience.map((r) => ({
    id: r.id,
    company: r.company,
    title: r.title,
    from: monthOf(r.startDate),
    to: r.endDate ? monthOf(r.endDate) : end,
  }));
  return { start: Math.min(end, ...roles.map((r) => r.from)), end, roles };
}

/** Where a month's middle falls on the chronology's axis, 0 to 1 (as `hangPlan` lays it). */
export const markerAt = ({ start, end }: Span, m: number) =>
  Math.min(1, Math.max(0, (m + 0.5 - start) / Math.max(1, end + 1 - start)));

/** The roles open in month `m`, newest start first, with how many months each had run. */
export function openAt(roles: readonly MarkerRole[], m: number) {
  return roles
    .filter((r) => r.from <= m && m <= r.to)
    .sort((a, b) => b.from - a.from)
    .map((role) => ({
      role,
      month: m - role.from + 1,
      of: role.to - role.from + 1,
    }));
}

/** Where `clientX` falls along a native range's travel, 0 to 1, the thumb's half width in from each end. */
export function travelAt(
  clientX: number,
  left: number,
  width: number,
  half: number
): number {
  const span = width - 2 * half;
  if (!(span > 0)) return 0;
  return Math.min(1, Math.max(0, (clientX - left - half) / span));
}

/** A year on or back from `m`, kept on the wall. */
export const yearStep = ({ start, end }: Span, m: number, dir: 1 | -1) =>
  Math.min(end, Math.max(start, m + 12 * dir));

/* The registrar's card index (Now). */

/** The card a riffle of `dx` px lands on, one card every `pitch` px, a leftward drag going on. */
export function riffle(at: number, dx: number, pitch: number, n: number) {
  if (n < 1) return 0;
  const step = pitch > 0 ? Math.round(-dx / pitch) : 0;
  return Math.min(n - 1, Math.max(0, at + step));
}

/** The first card of the next (dir 1) or the previous (dir -1) year from card `at`; the ends otherwise. */
export function yearCard(
  years: readonly number[],
  at: number,
  dir: 1 | -1
): number {
  const year = years[at];
  if (year === undefined) return 0;
  if (dir === 1) {
    const next = years.findIndex((y, i) => i > at && y !== year);
    return next === -1 ? years.length - 1 : next;
  }
  // Back: to the first card of this year, or of the year before if already there.
  let i = at;
  while (i > 0 && years[i - 1] === year) i--;
  if (i < at) return i;
  if (i === 0) return 0;
  const before = years[i - 1];
  while (i > 0 && years[i - 1] === before) i--;
  return i;
}
