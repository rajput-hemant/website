/**
 * The case study as a folded broadside (components/fold): its parts are the
 * panels of one sheet, two panels wide, and each panel has a place on the
 * sheet and a hinge, the edge it unfolds from. Pure, so the server page,
 * the fold map and the tests read the same layout.
 */

export type PanelKind =
  "title" | "particulars" | "section" | "figure" | "plate" | "stack" | "more";

/** How much of the sheet a panel covers: one panel, two tall, or the full width. */
export type PanelSize = "one" | "tall" | "wide";

/** The edge a panel unfolds from: the panel above it, or the one to its left. */
export type Hinge = "top" | "left" | "none";

export type PanelSpec = {
  id: string;
  kind: PanelKind;
  size?: PanelSize;
  /** Never folds: the panel the sheet is folded around (it carries the 3D plate, which cannot fold with CSS). */
  fixed?: boolean;
};

export type PlacedPanel = PanelSpec & {
  size: PanelSize;
  /** 1-based column and row on the two-wide sheet. */
  col: 1 | 2;
  row: number;
  cols: 1 | 2;
  rows: 1 | 2;
  hinge: Hinge;
  /** 1-based, in reading order: the panel number printed in its corner. */
  n: number;
};

export const SHEET_COLS = 2;
const COLUMNS: readonly (1 | 2)[] = [1, 2];

/**
 * Places panels in reading order into the first free cell that fits them,
 * left to right and top to bottom. A tall panel takes two rows of one
 * column, a wide one a whole row. When the last panel would leave a hole
 * beside it, it is widened to close the sheet. The first panel and any
 * `fixed` one never hinge (the sheet arrives with the first showing); a panel in the right column
 * with a neighbour on its left hinges from it, the others from the top.
 */
export function layoutSheet(specs: readonly PanelSpec[]): PlacedPanel[] {
  const taken = new Set<string>();
  const key = (c: number, r: number) => `${c}:${r}`;
  const free = (c: number, r: number) => !taken.has(key(c, r));
  const placed: PlacedPanel[] = [];

  specs.forEach((spec, i) => {
    const size = spec.size ?? "one";
    const cols = size === "wide" ? 2 : 1;
    const rows = size === "tall" ? 2 : 1;
    for (let r = 1; ; r++) {
      let at: 1 | 2 | null = null;
      for (const c of COLUMNS) {
        if (c + cols - 1 > SHEET_COLS) continue;
        let fits = true;
        for (let dc = 0; dc < cols; dc++) {
          for (let dr = 0; dr < rows; dr++) {
            if (!free(c + dc, r + dr)) fits = false;
          }
        }
        if (fits) {
          at = c;
          break;
        }
      }
      if (at === null) continue;
      for (let dc = 0; dc < cols; dc++) {
        for (let dr = 0; dr < rows; dr++) taken.add(key(at + dc, r + dr));
      }
      placed.push({
        ...spec,
        size,
        col: at,
        row: r,
        cols: cols === 2 ? 2 : 1,
        rows: rows === 2 ? 2 : 1,
        hinge: "none",
        n: i + 1,
      });
      break;
    }
  });

  // Close the sheet: a last single panel with an empty cell beside it takes the row.
  const last = placed.at(-1);
  if (last && last.cols === 1 && last.rows === 1) {
    const other = last.col === 1 ? 2 : 1;
    if (free(other, last.row)) {
      last.col = 1;
      last.cols = 2;
      last.size = "wide";
    }
  }

  for (const panel of placed) {
    if (panel.n === 1 || panel.fixed) continue;
    const leftTaken =
      panel.col === 2 &&
      placed.some(
        (p) =>
          p !== panel &&
          p.col === 1 &&
          p.cols === 1 &&
          p.row <= panel.row &&
          p.row + p.rows - 1 >= panel.row
      );
    panel.hinge = leftTaken ? "left" : "top";
  }
  return placed;
}

/** How many rows the sheet has once laid out. */
export const sheetRows = (panels: readonly PlacedPanel[]) =>
  panels.reduce((most, p) => Math.max(most, p.row + p.rows - 1), 0);

const ROMAN = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X"];

/** A panel's number as the sheet prints it. */
export const panelNumeral = (n: number) => ROMAN[n - 1] ?? String(n);
