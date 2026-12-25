/** A burn on the axis: a month (from T-0) with this many log entries. */
export type Burn = { t: number; count: number };

/** The log's entries as burns, one per month at or after T-0, oldest first. */
export function burnsOf(months: readonly number[]): Burn[] {
  const counts = new Map<number, number>();
  for (const t of months) if (t >= 0) counts.set(t, (counts.get(t) ?? 0) + 1);
  return [...counts]
    .map(([t, count]) => ({ t, count }))
    .sort((a, b) => a.t - b.t);
}
