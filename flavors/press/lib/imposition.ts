/**
 * Imposition: how a signature's pages sit on the press sheet before it is
 * folded. Pages are printed in printer's spreads (each pair on the sheet
 * adds up to the page count plus one, so they face each other once folded
 * and stitched), two spreads to a row on a four-up sheet, and every other
 * row printed upside down, head to head, as a work-and-turn sheet is. The
 * page count rounds up to a multiple of four; the extra pages are blanks.
 */

export type Cell = {
  /** Page number, from 1. */
  page: number;
  /** Grid row and column, from 1. */
  row: number;
  col: number;
  /** Printed upside down. */
  inverted: boolean;
};

/** Pages in the signature: the count rounded up to a whole sheet of four. */
export function pageCount(items: number): number {
  return Math.max(4, Math.ceil(items / 4) * 4);
}

/** The printer's spreads for `pages` pages: [12, 1], [2, 11], [10, 3]... */
export function printerSpreads(pages: number): [number, number][] {
  const spreads: [number, number][] = [];
  for (let i = 0; i < pages / 2; i++) {
    spreads.push(i % 2 === 0 ? [pages - i, i + 1] : [i + 1, pages - i]);
  }
  return spreads;
}

/**
 * Every page's cell on a sheet `columns` pages wide (an even number). An
 * upside-down row is also read right to left, since the whole row turned.
 */
export function impose(pages: number, columns: number): Cell[] {
  const perRow = Math.max(1, Math.floor(columns / 2));
  const spreads = printerSpreads(pages);
  const cells: Cell[] = [];
  spreads.forEach((spread, i) => {
    const row = Math.floor(i / perRow);
    const inverted = row % 2 === 1;
    spread.forEach((page, side) => {
      const at = (i % perRow) * 2 + side;
      const col = inverted ? columns - at : at + 1;
      cells.push({ page, row: row + 1, col, inverted });
    });
  });
  return cells.sort((a, b) => a.page - b.page);
}

/**
 * The CSS that places the list's items (`li:nth-child(page)`) and the
 * sheet's drawn pages (`[data-page="n"]`) on their cells, for one layout.
 * Custom properties only, so the stylesheet decides when each applies.
 */
export function imposeCss(
  cells: readonly Cell[],
  scope: string,
  prefix: string
): string {
  return cells
    .map(
      (cell) =>
        `${scope} > li:nth-child(${cell.page}), ${scope}-pages > [data-page="${cell.page}"] { --${prefix}-row: ${cell.row}; --${prefix}-col: ${cell.col}; --${prefix}-inv: ${cell.inverted ? 1 : 0}; }`
    )
    .join("\n");
}
