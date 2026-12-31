/**
 * Where the orrery's names go. Each planet's name is tried under it, over
 * it, then to each side (away from the sun first, near the middle), and
 * takes the first place that clears every name already set, every planet
 * with its moons, and the sun, inside the drawing. The chosen planet is set
 * first and always shown; the rest in order of nearness to the reader, so
 * the near names win. A name with no clear place is left off the drawing
 * (the radios and the table under it list every case).
 */

export type LabelBody = {
  index: number;
  x: number;
  y: number;
  /** The body's reach, its moons included, in drawing units. */
  reach: number;
  title: string;
  /** Larger is nearer the reader. */
  depth: number;
};

export type Box = { x: number; y: number; w: number; h: number };

export type LabelPlace = {
  index: number;
  /** The text's anchor point and baseline. */
  x: number;
  y: number;
  anchor: "start" | "middle" | "end";
  box: Box;
};

export type LabelOptions = {
  /** The name's font size, drawing units. */
  size: number;
  /** The sun's radius. */
  sun: number;
  /** The drawing's bounds. */
  bounds: Box;
  /** The chosen planet, set first and always shown. */
  chosen: number;
  /** The space between a body and its name. */
  gap?: number;
  /** The clear space kept round each name, from other names and bodies. */
  pad?: number;
};

/**
 * Width of a name in the edition's spaced capitals: about 0.72 em a letter
 * plus the 0.1 em tracking, and the 6 unit stroke round it.
 */
export const labelWidth = (title: string, size: number) =>
  title.length * size * 0.82 + 6;

const overlaps = (a: Box, b: Box) =>
  a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;

const inside = (a: Box, b: Box) =>
  a.x >= b.x && a.y >= b.y && a.x + a.w <= b.x + b.w && a.y + a.h <= b.y + b.h;

const circleBox = (x: number, y: number, r: number): Box => ({
  x: x - r,
  y: y - r,
  w: r * 2,
  h: r * 2,
});

export function placeLabels(
  bodies: readonly LabelBody[],
  options: LabelOptions
): LabelPlace[] {
  const { size, sun, bounds, chosen } = options;
  const gap = options.gap ?? size * 0.35;
  const pad = options.pad ?? size * 0.3;
  const grow = (b: Box): Box => ({
    x: b.x - pad,
    y: b.y - pad,
    w: b.w + pad * 2,
    h: b.h + pad * 2,
  });
  const h = size * 1.05;
  const ascent = size * 0.8;
  const obstacles = [
    { index: -1, box: circleBox(0, 0, sun) },
    ...bodies.map((b) => ({
      index: b.index,
      box: circleBox(b.x, b.y, b.reach),
    })),
  ];
  const order = [...bodies].sort((a, b) =>
    a.index === chosen ? -1 : b.index === chosen ? 1 : b.depth - a.depth
  );
  const placed: LabelPlace[] = [];
  for (const b of order) {
    const w = labelWidth(b.title, size);
    const r = b.reach + gap;
    const at = (
      box: Box,
      anchor: LabelPlace["anchor"],
      x: number
    ): LabelPlace => ({ index: b.index, x, y: box.y + ascent, anchor, box });
    const under = at({ x: b.x - w / 2, y: b.y + r, w, h }, "middle", b.x);
    const over = at({ x: b.x - w / 2, y: b.y - r - h, w, h }, "middle", b.x);
    const right = at({ x: b.x + r, y: b.y - h / 2, w, h }, "start", b.x + r);
    const left = at({ x: b.x - r - w, y: b.y - h / 2, w, h }, "end", b.x - r);
    // Near the middle, the side away from the sun comes before over and under.
    const away = b.x < 0 ? left : right;
    const toward = b.x < 0 ? right : left;
    const tries =
      Math.abs(b.x) < sun * 4
        ? [away, under, over, toward]
        : [under, over, away, toward];
    const clear = tries.find((t) => {
      const room = grow(t.box);
      return (
        inside(t.box, bounds) &&
        placed.every((p) => !overlaps(p.box, room)) &&
        obstacles.every((o) => o.index === b.index || !overlaps(o.box, room))
      );
    });
    if (clear) placed.push(clear);
    else if (b.index === chosen && tries[0]) placed.push(tries[0]);
  }
  return placed;
}
