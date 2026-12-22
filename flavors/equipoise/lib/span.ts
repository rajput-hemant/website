/**
 * Roles laid on one month axis, for the pencil chronology and the hung
 * register: where each starts and ends as a share of the whole career, and
 * the whole years the axis crosses, for its ticks.
 */
export type Spanned = {
  /** 0..1 from the first month on record to `now`. */
  from: number;
  to: number;
  months: number;
};

export function spans(
  roles: readonly { start: number; end: number | null }[],
  now: number
): { rows: Spanned[]; first: number; years: { year: number; at: number }[] } {
  const first = Math.min(now, ...roles.map((r) => r.start));
  const span = Math.max(1, now - first);
  const at = (month: number) =>
    Math.min(1, Math.max(0, (month - first) / span));
  const rows = roles.map((r) => {
    const end = Math.max(r.start, Math.min(now, r.end ?? now));
    return { from: at(r.start), to: at(end), months: end - r.start + 1 };
  });
  const years: { year: number; at: number }[] = [];
  for (
    let year = Math.ceil(first / 12);
    year * 12 <= now && years.length < 60;
    year++
  ) {
    years.push({ year, at: at(year * 12) });
  }
  return { rows, first, years };
}
