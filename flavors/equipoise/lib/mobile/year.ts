/** A year we can trust: a whole number (or its digits) in a sane range. */
export function plausibleYear(value: unknown): number | null {
  const n =
    typeof value === "number"
      ? value
      : typeof value === "string" && /^\s*\d{4}\s*$/.test(value)
        ? Number(value)
        : Number.NaN;
  if (!Number.isFinite(n)) return null;
  const year = Math.round(n);
  return year >= 1950 && year <= 2200 ? year : null;
}
