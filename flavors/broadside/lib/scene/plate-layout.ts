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

/**
 * Advance widths of Anybody ExtraBold at the plate's width (semi-expanded),
 * in thousandths of an em, for the printable ASCII range (space to tilde).
 * Measured once in the browser; within about 1% of the real setting.
 */
const ADVANCE: readonly number[] = [
  301, 305, 337, 880, 750, 872, 950, 211, 432, 437, 337, 337, 363, 544, 283,
  581, 716, 680, 734, 735, 719, 724, 732, 659, 722, 734, 290, 345, 500, 347,
  499, 735, 1096, 866, 804, 798, 794, 684, 633, 827, 818, 372, 792, 755, 616,
  1066, 931, 828, 761, 829, 786, 803, 765, 830, 818, 1197, 815, 837, 705, 443,
  587, 443, 461, 772, 403, 788, 789, 740, 794, 787, 592, 798, 779, 349, 366,
  746, 347, 1142, 775, 791, 789, 790, 771, 777, 625, 773, 747, 1106, 772, 738,
  660, 470, 244, 463, 513,
];
/** For anything outside the table: about an average capital. */
const ADVANCE_OTHER = 780;
/** The title's tracking, em. */
export const TITLE_TRACKING = -0.03;

/**
 * The title's width at `size`, from the advance table: the same number on
 * the server (the SVG poster) and in the browser (the canvas plate), so
 * both pick the same size and the poster never runs off its own edge.
 */
export const titleMeasure: Measure = (text, size) => {
  let units = 0;
  let count = 0;
  for (const ch of text) {
    units += ADVANCE[(ch.codePointAt(0) ?? 0) - 32] ?? ADVANCE_OTHER;
    count++;
  }
  return (units / 1000 + TITLE_TRACKING * count) * size * 1.01;
};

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
