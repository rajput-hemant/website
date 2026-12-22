/** The project page's section plane, as numbers: no React, no three.js. */

/** The deepest the plane goes, as a fraction of the piece's length: a sliver always stands. */
export const MIN_CUT = 0.08;

/** Where the plane stands while section `k` of `count` is read: deeper with each one. */
export const cutStop = (k: number, count: number) =>
  1 - ((k + 1) / (count + 1)) * (1 - MIN_CUT);

/** The bay column the plane is cutting at `cut`, from the west face, 0-based. */
export const cutBay = (cut: number, cols: number) =>
  Math.min(cols - 1, Math.max(0, Math.ceil(cut * cols - 1e-6) - 1));

/** The tools in bay column `col`: one per row, an open bay where the stack runs out. */
export const toolsAt = (
  tools: readonly string[],
  col: number,
  cols: number,
  rows: number
) => Array.from({ length: rows }, (_, r) => tools[r * cols + col] ?? null);

