/**
 * The handscroll's measure, in rem, for the wide layout (from 1024px with
 * motion on): every panel has a fixed width, so the band of garden drawn
 * across the top can be laid out on the server to the panel and line up
 * with the text below it at any length.
 */
export type PanelKind =
  "opening" | "plate" | "part" | "figure" | "materials" | "end";

export const PANEL_REM: Record<PanelKind, number> = {
  opening: 30,
  plate: 50,
  part: 27,
  figure: 36,
  materials: 22,
  end: 28,
};

/** Space between panels, before the first and after the last (the rollers' margins). */
export const GAP_REM = 4.5;
export const LEAD_REM = 3;
export const TAIL_REM = 6;
/** The scroller's snap padding: a panel at rest stands this far in. */
export const HS_PAD_REM = 3;
/** The band of garden over the panels. */
export const BAND_REM = 9;

export type ScrollLayout = {
  /** Left edge of each panel from the track's start. */
  starts: number[];
  widths: number[];
  /** The whole track. */
  total: number;
};

export function scrollLayout(kinds: readonly PanelKind[]): ScrollLayout {
  const starts: number[] = [];
  const widths: number[] = [];
  let x = LEAD_REM;
  kinds.forEach((kind, i) => {
    if (i > 0) x += GAP_REM;
    starts.push(x);
    const w = PANEL_REM[kind];
    widths.push(w);
    x += w;
  });
  return { starts, widths, total: x + TAIL_REM };
}

/** Where a panel's middle falls along the track, 0..1. */
export function alongPanel(layout: ScrollLayout, index: number, at = 0.5) {
  const start = layout.starts[index];
  const width = layout.widths[index];
  if (start === undefined || width === undefined || layout.total <= 0) return 0;
  return (start + width * at) / layout.total;
}

const ROMAN: [number, string][] = [
  [10, "X"],
  [9, "IX"],
  [5, "V"],
  [4, "IV"],
  [1, "I"],
];

/** Part numbers as a scroll's sections are counted: I, II, III. */
export function roman(n: number): string {
  if (!Number.isFinite(n) || n < 1 || n > 39) return String(n);
  let left = Math.floor(n);
  let out = "";
  for (const [value, mark] of ROMAN) {
    while (left >= value) {
      out += mark;
      left -= value;
    }
  }
  return out;
}
