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

/**
 * A part with no heading of its own is named by its opening words, never
 * by a made-up title: the first clause of its first paragraph, cut to at
 * most `max` words (with an ellipsis where it was cut). Empty when the
 * part has no text at all.
 */
export function openingWords(paragraph: string, max = 7): string {
  const text = paragraph.replace(/\s+/g, " ").trim();
  if (!text) return "";
  const clause = (text.split(/[.;:!?](?:\s|$)|,\s|\s\(/)[0] ?? text).trim();
  const words = clause.split(" ").filter(Boolean);
  if (words.length <= max) return clause;
  return `${words
    .slice(0, max)
    .join(" ")
    .replace(/[,;:]$/, "")}\u2026`;
}

/** Two scroll positions this close (px) are one place on the scroll. */
const SAME_PX = 2;

/**
 * Where each panel comes to rest: its snap position, held inside the
 * scroll's travel. Near the end several panels share the last position,
 * since the scroll cannot roll the final ones to the start.
 */
export function restingStops(raw: readonly number[], max: number): number[] {
  return raw.map((left) => Math.min(Math.max(0, max), Math.max(0, left)));
}

/**
 * The next place to roll to from where the scroll actually is, one way or
 * the other: the first stop past it, or the last stop before it. Null at
 * that end. Stepping from the position rather than a panel's index means
 * the last panels, which share one stop, never leave a press doing nothing.
 */
export function stepStop(
  stops: readonly number[],
  left: number,
  dir: 1 | -1
): number | null {
  if (dir > 0) {
    const next = stops.find((stop) => stop > left + SAME_PX);
    return next ?? null;
  }
  let back: number | null = null;
  for (const stop of stops) if (stop < left - SAME_PX) back = stop;
  return back;
}

/**
 * The panels the scroll shows at rest, first and last index: one panel
 * mid-scroll, and at the end every panel that shares the last stop.
 */
export function panelsInView(
  stops: readonly number[],
  left: number
): [number, number] {
  let last = 0;
  stops.forEach((stop, i) => {
    if (stop <= left + SAME_PX) last = i;
  });
  const at = stops[last] ?? 0;
  let first = last;
  while (first > 0 && Math.abs((stops[first - 1] ?? -1e9) - at) <= SAME_PX)
    first -= 1;
  return [first, last];
}

/** "Part 2 of 6", or at the end "Parts 5 and 6 of 6". */
export function partReading(
  [first, last]: readonly [number, number],
  count: number
): string {
  if (first === last) return `Part ${Math.min(count, first + 1)} of ${count}`;
  const join = last === first + 1 ? "and" : "to";
  return `Parts ${first + 1} ${join} ${last + 1} of ${count}`;
}
