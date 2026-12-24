/**
 * The plumb line on the pencil chronology (/resume): a bob on a thread
 * hung from a clip that rides the year rule. Wherever it hangs it falls
 * through every role that was running that month, and says which. The
 * axis is the chronology's own (`spans`): the first month on record to
 * this month. A role runs from its first month to its last, the end month
 * included, as its pencilled bar is drawn.
 */

export type PlumbRole = { company: string; start: number; end: number | null };

const MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

/** "Mar 2025", for a month count (year times 12 plus month). */
export function monthWords(month: number): string {
  const year = Math.floor(month / 12);
  return `${MONTHS[month - year * 12] ?? ""} ${year}`;
}

/** Where `month` falls on the axis from `first` to `now`, 0 to 1. */
export function shareOf(month: number, first: number, now: number): number {
  const span = Math.max(1, now - first);
  return Math.min(1, Math.max(0, (month - first) / span));
}

/** The month nearest `share` (0 to 1) of the axis from `first` to `now`. */
export function monthAt(share: number, first: number, now: number): number {
  const s = Number.isFinite(share) ? Math.min(1, Math.max(0, share)) : 1;
  return first + Math.round(s * Math.max(0, now - first));
}

/** The roles (their indices, in the order given) running in `month`. */
export function crossing(
  roles: readonly PlumbRole[],
  month: number,
  now: number
): number[] {
  const out: number[] = [];
  roles.forEach((role, i) => {
    const end = Math.max(role.start, Math.min(now, role.end ?? now));
    if (month >= role.start && month <= end) out.push(i);
  });
  return out;
}

/** What the line falls through in `month`: "3 at once: A, B, C". */
export function throughWords(
  roles: readonly PlumbRole[],
  month: number,
  now: number
): string {
  const at = crossing(roles, month, now);
  if (at.length === 0) return "between roles";
  const names = at.map((i) => roles[i]?.company ?? "").join(", ");
  return at.length === 1
    ? `one role: ${names}`
    : `${at.length} at once: ${names}`;
}

/** What the plumb line says where it hangs: "Mar 2025, 3 at once: A, B, C". */
export const plumbWords = (
  roles: readonly PlumbRole[],
  month: number,
  now: number
) => `${monthWords(month)}, ${throughWords(roles, month, now)}`;
