/**
 * The time clock by the rack (Experience): every role laid on one paper
 * tape by the month, and the cards on the clock at any month the reader
 * punches. Months are indices (`year * 12 + month - 1`), so this is pure
 * arithmetic, the same on the server and in the browser.
 */
export type Shift = {
  id: string;
  company: string;
  /** Month index punched in, and out (null: still on the clock). */
  start: number;
  end: number | null;
};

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

/** "Sep 2024". */
export const monthName = (month: number) =>
  `${MONTHS[((month % 12) + 12) % 12] ?? ""} ${Math.floor(month / 12)}`;

/** Whether a shift was on the clock in a month (its last month included). */
export const onClock = (shift: Shift, month: number, today: number) =>
  shift.start <= month && month <= (shift.end ?? today);

/** The shifts on the clock in a month, in the rack's order. */
export const onTheClock = (
  shifts: readonly Shift[],
  month: number,
  today: number
) => shifts.filter((shift) => onClock(shift, month, today));

/** The tape's first and last months: the first punch in to today. */
export function tapeSpan(
  shifts: readonly Shift[],
  today: number
): { first: number; last: number } {
  let first = today;
  for (const shift of shifts) first = Math.min(first, shift.start);
  return { first, last: Math.max(first, today) };
}

/** Where a shift lies on the tape, as fractions of its length. */
export function barOf(
  shift: Shift,
  span: { first: number; last: number },
  today: number
): { left: number; width: number } {
  const months = span.last - span.first + 1;
  const end = Math.min(shift.end ?? today, span.last);
  const left = (shift.start - span.first) / months;
  const width = (end - shift.start + 1) / months;
  return { left, width: Math.max(width, 1 / months) };
}

/** What the clock says for a month: "Sep 2024: Lightwork AI and Proghit". */
export function clockLine(
  shifts: readonly Shift[],
  month: number,
  today: number
): string {
  const on = onTheClock(shifts, month, today).map((s) => s.company);
  const who =
    on.length === 0
      ? "off the clock"
      : on.length === 1
        ? `on the clock at ${on[0]}`
        : `on the clock at ${on.slice(0, -1).join(", ")} and ${on.at(-1)}`;
  return `${monthName(month)}: ${who}`;
}
