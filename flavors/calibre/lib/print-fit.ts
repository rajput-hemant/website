/** The printable height of the shorter sheet (Letter, 12 mm margins), CSS px. */
export const SHEET_PX = ((279.4 - 24) * 96) / 25.4;
/** The certificate never prints smaller than this share of its type. */
export const MIN_FIT = 0.72;

/**
 * The type scale that fits a sheet `height` px tall into `room`, from the
 * scale it was measured at. Type and spacing are rem-based, so height
 * follows the scale nearly in proportion; a hair under keeps the last line
 * on the page.
 */
export function printFit(height: number, room: number, current = 1): number {
  if (height <= 0) return current;
  const next = current * Math.min(1, (room * 0.985) / height);
  return Math.max(MIN_FIT, Math.min(1, next));
}
