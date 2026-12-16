import { titleLines, type Plate } from "@/flavors/broadside/lib/plates";

/**
 * Where everything sits on a printed plate, in plate pixels. One layout feeds
 * both the 2D canvas that becomes the sheet's texture and the SVG poster, so
 * the poster and the live sheet are the same page. `measure` is injected: the
 * canvas passes real text metrics, the poster an estimate. No DOM here.
 */
export const PLATE_W = 768;
export const PLATE_H = 1024;
const MARGIN = 40;
const MEASURE = PLATE_W - MARGIN * 2;

export type Measure = (text: string, size: number) => number;

export type PlateLayout = {
  /** Registration crosses, centred on these points. */
  marks: readonly (readonly [number, number])[];
  header: { left: string; right: string; y: number };
  rule: { y: number };
  title: { text: string; size: number; y: number }[];
  block: { x: number; y: number; w: number; h: number };
  numeral: { text: string; size: number; x: number; y: number };
  footer: { left: string; right: string; y: number };
};

/** The title's size: as large as fits the measure on its longest line, within bounds. */
export function fitSize(
  lines: readonly string[],
  measure: Measure,
  max: number,
  min: number
): number {
  let size = max;
  while (size > min) {
    const widest = Math.max(...lines.map((line) => measure(line, size)), 0);
    if (widest <= MEASURE) break;
    size -= 4;
  }
  return size;
}

export function layoutPlate(plate: Plate, measure: Measure): PlateLayout {
  const lines = titleLines(plate.title, 12);
  const size = fitSize(lines, measure, 168, 56);
  const first = 150 + size * 0.78;
  const title = lines.map((text, i) => ({
    text,
    size,
    y: first + i * size * 0.88,
  }));
  const blockTop = Math.max(first + (lines.length - 1) * size * 0.88 + 60, 520);
  const blockH = 880 - blockTop;
  return {
    marks: [
      [20, 20],
      [PLATE_W - 20, 20],
      [20, PLATE_H - 20],
      [PLATE_W - 20, PLATE_H - 20],
    ],
    header: {
      left: `Nº ${plate.n}`,
      right: plate.year,
      y: 78,
    },
    rule: { y: 100 },
    title,
    block: { x: MARGIN, y: blockTop, w: MEASURE, h: blockH },
    numeral: {
      text: plate.n,
      size: Math.min(blockH * 1.18, 420),
      x: MARGIN + 18,
      y: blockTop + blockH - 14,
    },
    footer: {
      left: plate.kicker,
      right: plate.stack.slice(0, 3).join("  /  "),
      y: 944,
    },
  };
}
