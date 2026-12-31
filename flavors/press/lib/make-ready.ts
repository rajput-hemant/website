/**
 * The make-ready sheet on /about, laid out by ink count: no React here, so
 * the packing is unit-tested on its own.
 */

/** The sheet's columns at `md` and up. */
export const SHEET_COLS = 6;

/**
 * How many of the sheet's six columns a drawdown takes for a group of `n`
 * skills: a long list the whole width, so its names run in a few lines; a
 * middling one half; a short one a third.
 */
export const spanFor = (n: number) => (n >= 12 ? 6 : n >= 6 ? 3 : 2);

/** A drawdown placed on the sheet: which group (by its index) and its span. */
export type Placed = { index: number; span: number };

/**
 * Packs the groups into rows of {@link SHEET_COLS}: each takes the first
 * row with room for it, in order, so a short group after a long one fills
 * the gap before it rather than leaving a half-empty row. Any room a row
 * keeps goes to its last drawdown, except on the last row, where `tail`
 * columns (at least) are kept for the tins figure. Returns the rows in
 * order; the page renders them in that order, so reading order and the
 * sheet agree.
 */
export function packSheet(counts: readonly number[], tail = 2): Placed[][] {
  const rows: Placed[][] = [];
  const used: number[] = [];
  counts.forEach((n, index) => {
    const span = spanFor(n);
    let row = used.findIndex((u) => u + span <= SHEET_COLS);
    if (row < 0) {
      row = rows.length;
      rows.push([]);
      used.push(0);
    }
    rows[row]?.push({ index, span });
    used[row] = (used[row] ?? 0) + span;
  });
  rows.forEach((row, r) => {
    const room = SHEET_COLS - (used[r] ?? 0);
    const last = row.at(-1);
    if (!last || room === 0) return;
    const keep = r === rows.length - 1 && room >= tail ? room : 0;
    last.span += room - keep;
  });
  return rows;
}

/** The columns the tins figure takes after the packed rows: what the last row left, or a row of its own. */
export function tailSpan(rows: readonly Placed[][]): number {
  const last = rows.at(-1);
  if (!last) return SHEET_COLS;
  const room = SHEET_COLS - last.reduce((sum, p) => sum + p.span, 0);
  return room > 0 ? room : SHEET_COLS;
}
