/** The light dial's face, in its own units: a sun's arc over a ground line. */
export const DIAL_W = 240;
export const DIAL_H = 64;

const W = DIAL_W;
const H = DIAL_H;

/** The sun's path over the dial, as the light model runs it: up, over, down. */
export const arcPoint = (f: number) =>
  [8 + f * (W - 16), H - 10 - Math.sin(Math.PI * f) * (H - 22)] satisfies [
    number,
    number,
  ];

/**
 * The pivot the pointer's angle is read about: under the middle of the
 * face, below the hour figures, so every point on the face (the figures
 * included) has an angle, and the sun never jumps end to end.
 */
const PIVOT_Y = H + 16;

/** The angle of a point about the pivot, in the arc's proportions. */
const angleOf = (x: number, y: number) =>
  Math.atan2(
    Math.max(0, (PIVOT_Y - y) / (H - 22)),
    (x - W / 2) / ((W - 16) / 2)
  );

/**
 * Where on its arc the sun stands for a point on the face: the arc point
 * on the ray from the pivot through the pointer, so a pointer on the arc
 * puts the sun under it, and anywhere else the sun follows its angle.
 * 0 to 1.
 */
export function arcFraction(x: number, y: number): number {
  const want = angleOf(x, y);
  // The arc's angle falls from pi to 0 as f runs 0 to 1: bisect for it.
  let lo = 0;
  let hi = 1;
  for (let i = 0; i < 24; i++) {
    const mid = (lo + hi) / 2;
    const [px, py] = arcPoint(mid);
    const at = angleOf(px, py);
    if (at > want) lo = mid;
    else hi = mid;
  }
  return (lo + hi) / 2;
}

/** The hours figured under the ground line. */
export const DIAL_TICKS = [6, 9, 12, 15, 18];

/** The ground line's height on the face. */
export const DIAL_GROUND = H - 10;

/** A press this close to a figure, in face units, is a press on it. */
const FIGURE_REACH = 8;

/**
 * Where on its arc the sun goes for a press on the face, 0 to 1. On or
 * under the ground line, where the hour figures stand, only the press's
 * across counts: the ground is the dial's own scale, so a figure gives its
 * own hour exactly, and between figures the hour runs evenly. Above the
 * ground the sun follows the pointer's angle (`arcFraction`).
 */
export function faceFraction(x: number, y: number): number {
  if (y < DIAL_GROUND - 3) return arcFraction(x, y);
  const span = DIAL_TICKS.length - 1;
  for (let i = 0; i <= span; i++) {
    const f = i / span;
    if (Math.abs(x - arcPoint(f)[0]) <= FIGURE_REACH) return f;
  }
  return Math.min(1, Math.max(0, (x - 8) / (W - 16)));
}
