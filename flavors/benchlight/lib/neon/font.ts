/**
 * The bench's lettering: a single-line, monoline lowercase drawn for glass.
 * Every letter is a few strokes a bender can make from one length of tube:
 * straight runs (bent sharp on the crossfire) and round ones (curved slowly
 * over the ribbon burner). Units are the x-height: the baseline is y = 0,
 * the x-height y = 1, ascenders reach 1.55 and descenders -0.55. Angles are
 * in degrees, counter-clockwise from the right; an arc runs from its first
 * angle to its second, the way the sign of the difference says.
 */
export type Move = readonly ["M" | "L", number, number];
export type Arc = readonly ["A", number, number, number, number, number];
export type Seg = Move | Arc;
export type Stroke = readonly Seg[];
export type Glyph = { w: number; strokes: readonly Stroke[] };

const ASC = 1.55;
const DESC = -0.55;

/** A full circle of radius r about (cx, cy), from angle a. */
const ring = (cx: number, cy: number, r: number, a = 90): Stroke => [
  ["A", cx, cy, r, a, a + 360],
];
const line = (x0: number, y0: number, x1: number, y1: number): Stroke => [
  ["M", x0, y0],
  ["L", x1, y1],
];
/**
 * The dot of an i or a j: a short stub, as a tube dot is made, long enough
 * that its glass still shows between the turns down to the paint.
 */
const dot = (x: number): Stroke => line(x, 1.3, x, 1.5);

export const GLYPHS: Readonly<Record<string, Glyph>> = {
  a: { w: 1, strokes: [ring(0.5, 0.5, 0.5, 0), line(1, 1, 1, 0)] },
  b: { w: 1, strokes: [line(0, ASC, 0, 0), ring(0.5, 0.5, 0.5, 180)] },
  c: { w: 0.92, strokes: [[["A", 0.5, 0.5, 0.5, 45, 315]]] },
  d: { w: 1, strokes: [ring(0.5, 0.5, 0.5, 0), line(1, ASC, 1, 0)] },
  e: {
    w: 1,
    strokes: [
      [
        ["M", 0, 0.5],
        ["L", 1, 0.5],
        ["A", 0.5, 0.5, 0.5, 0, 320],
      ],
    ],
  },
  f: {
    w: 0.7,
    strokes: [
      [
        ["A", 0.55, 1.27, 0.25, 50, 180],
        ["L", 0.3, 0],
      ],
      line(0, 1, 0.66, 1),
    ],
  },
  g: {
    w: 1,
    strokes: [
      ring(0.5, 0.5, 0.5, 0),
      [
        ["M", 1, 1],
        ["L", 1, -0.1],
        ["A", 0.55, -0.1, 0.45, 0, -160],
      ],
    ],
  },
  h: {
    w: 1,
    strokes: [
      line(0, ASC, 0, 0),
      [
        ["A", 0.5, 0.5, 0.5, 180, 0],
        ["L", 1, 0],
      ],
    ],
  },
  i: { w: 0.2, strokes: [line(0.1, 1, 0.1, 0), dot(0.1)] },
  j: {
    w: 0.55,
    strokes: [
      [
        ["M", 0.45, 1],
        ["L", 0.45, -0.2],
        ["A", 0.15, -0.2, 0.3, 0, -180],
      ],
      dot(0.45),
    ],
  },
  k: {
    w: 0.85,
    strokes: [
      line(0, ASC, 0, 0),
      [
        ["M", 0.85, 1],
        ["L", 0, 0.38],
      ],
      line(0.27, 0.58, 0.85, 0),
    ],
  },
  l: {
    w: 0.3,
    strokes: [
      [
        ["M", 0, ASC],
        ["L", 0, 0.22],
        ["A", 0.22, 0.22, 0.22, 180, 270],
      ],
    ],
  },
  m: {
    w: 1.4,
    strokes: [
      [
        ["M", 0, 0],
        ["L", 0, 0.65],
        ["A", 0.35, 0.65, 0.35, 180, 0],
        ["L", 0.7, 0],
      ],
      [
        ["A", 1.05, 0.65, 0.35, 180, 0],
        ["L", 1.4, 0],
      ],
    ],
  },
  n: {
    w: 1,
    strokes: [
      [
        ["M", 0, 0],
        ["L", 0, 0.5],
        ["A", 0.5, 0.5, 0.5, 180, 0],
        ["L", 1, 0],
      ],
    ],
  },
  o: { w: 1, strokes: [ring(0.5, 0.5, 0.5, 90)] },
  p: { w: 1, strokes: [line(0, 1, 0, DESC), ring(0.5, 0.5, 0.5, 180)] },
  q: { w: 1, strokes: [ring(0.5, 0.5, 0.5, 0), line(1, 1, 1, DESC)] },
  r: {
    w: 0.72,
    strokes: [
      [
        ["M", 0, 0],
        ["L", 0, 0.5],
        ["A", 0.5, 0.5, 0.5, 180, 55],
      ],
    ],
  },
  s: {
    w: 0.8,
    strokes: [
      [
        ["A", 0.4, 0.75, 0.25, 20, 270],
        ["A", 0.4, 0.25, 0.25, 90, -160],
      ],
    ],
  },
  t: {
    w: 0.66,
    strokes: [
      [
        ["M", 0.28, 1.36],
        ["L", 0.28, 0.22],
        ["A", 0.5, 0.22, 0.22, 180, 270],
      ],
      line(0, 1, 0.62, 1),
    ],
  },
  u: {
    w: 1,
    strokes: [
      [
        ["M", 0, 1],
        ["L", 0, 0.5],
        ["A", 0.5, 0.5, 0.5, 180, 360],
      ],
      line(1, 1, 1, 0),
    ],
  },
  v: {
    w: 0.9,
    strokes: [
      [
        ["M", 0, 1],
        ["L", 0.45, 0],
        ["L", 0.9, 1],
      ],
    ],
  },
  w: {
    w: 1.3,
    strokes: [
      [
        ["M", 0, 1],
        ["L", 0.33, 0],
        ["L", 0.65, 0.8],
        ["L", 0.97, 0],
        ["L", 1.3, 1],
      ],
    ],
  },
  x: { w: 0.85, strokes: [line(0, 1, 0.85, 0), line(0.85, 1, 0, 0)] },
  y: { w: 0.9, strokes: [line(0, 1, 0.45, 0), line(0.9, 1, 0.2, DESC)] },
  z: {
    w: 0.85,
    strokes: [
      [
        ["M", 0, 1],
        ["L", 0.85, 1],
        ["L", 0, 0],
        ["L", 0.85, 0],
      ],
    ],
  },
  "0": {
    w: 0.9,
    strokes: [
      [
        ["M", 0, 0.45],
        ["L", 0, 0.95],
        ["A", 0.45, 0.95, 0.45, 180, 0],
        ["L", 0.9, 0.45],
        ["A", 0.45, 0.45, 0.45, 0, -180],
      ],
    ],
  },
  "1": {
    w: 0.6,
    strokes: [
      [
        ["M", 0.05, 1.12],
        ["L", 0.45, 1.4],
        ["L", 0.45, 0],
      ],
    ],
  },
  "2": {
    w: 0.9,
    strokes: [
      [
        ["A", 0.45, 0.95, 0.45, 160, -30],
        ["L", 0, 0],
        ["L", 0.9, 0],
      ],
    ],
  },
  "3": {
    w: 0.85,
    strokes: [
      [
        ["A", 0.42, 1.05, 0.35, 150, -90],
        ["A", 0.42, 0.37, 0.33, 90, -150],
      ],
    ],
  },
  "4": {
    w: 0.95,
    strokes: [
      [
        ["M", 0.7, 0],
        ["L", 0.7, 1.4],
        ["L", 0, 0.4],
        ["L", 0.95, 0.4],
      ],
    ],
  },
  "5": {
    w: 0.9,
    strokes: [
      [
        ["M", 0.85, 1.4],
        ["L", 0.12, 1.4],
        ["L", 0.16, 0.79],
        ["A", 0.45, 0.45, 0.45, 130, -150],
      ],
    ],
  },
  "6": {
    w: 0.9,
    strokes: [
      [
        ["M", 0.78, 1.4],
        ["L", 0.03, 0.6],
        ["A", 0.45, 0.45, 0.45, 160, 520],
      ],
    ],
  },
  "7": {
    w: 0.9,
    strokes: [
      [
        ["M", 0, 1.4],
        ["L", 0.9, 1.4],
        ["L", 0.3, 0],
      ],
    ],
  },
  "8": {
    w: 0.9,
    strokes: [
      [
        ["A", 0.45, 1.07, 0.33, 270, 630],
        ["A", 0.45, 0.37, 0.37, 90, -270],
      ],
    ],
  },
  "9": {
    w: 0.9,
    strokes: [ring(0.45, 0.95, 0.45, -20), line(0.87, 0.8, 0.35, 0)],
  },
  ".": { w: 0.2, strokes: [line(0.1, 0, 0.1, 0.13)] },
  "-": { w: 0.6, strokes: [line(0.05, 0.5, 0.55, 0.5)] },
  "+": {
    w: 0.8,
    strokes: [line(0.4, 0.15, 0.4, 0.85), line(0.05, 0.5, 0.75, 0.5)],
  },
  "?": {
    w: 0.8,
    strokes: [
      [
        ["A", 0.4, 1.1, 0.33, 160, -60],
        ["L", 0.4, 0.42],
      ],
      line(0.4, 0, 0.4, 0.13),
    ],
  },
};

/** The space between words, and between letters, in x-heights. */
export const SPACE = 0.8;
export const TRACK = 0.22;

/** The characters the lettering can bend; anything else is left out. */
export const bendable = (ch: string) => Object.hasOwn(GLYPHS, ch);
