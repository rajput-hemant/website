/**
 * Where the orrery's names go. Each planet's name is tried under it, over
 * it, then to each side (away from the sun first, near the middle), and
 * takes the first place that clears every name already set, every planet
 * with its moons, and the sun, inside the drawing. The chosen planet is set
 * first and always shown; the rest in order of nearness to the reader, so
 * the near names win. A name with no clear place beside its planet is set
 * further out, on a short leader line back to it, in the nearest place
 * that is clear; only a name with no clear place at all is left off (the
 * radios and the table under it list every case). A name keeps the side it
 * had at the last turn while that side is still clear (`previous`), so a
 * turn moves it only when it must, never back and forth step by step.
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

/** Where round its planet a name sits: beside it, or further out on a leader. */
export type LabelSide = string;

export type LabelPlace = {
  index: number;
  side: LabelSide;
  /** From the planet's edge to the name, when it is set further out. */
  leader: { x1: number; y1: number; x2: number; y2: number } | null;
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
  /** Each name's side at the last turn: kept while it is still clear. */
  previous?: ReadonlyMap<number, LabelSide>;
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
  const grow = (b: Box, by = pad): Box => ({
    x: b.x - by,
    y: b.y - by,
    w: b.w + by * 2,
    h: b.h + by * 2,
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
      side: LabelSide,
      box: Box,
      anchor: LabelPlace["anchor"],
      x: number,
      leader = false
    ): LabelPlace => ({
      index: b.index,
      side,
      x,
      y: box.y + ascent,
      anchor,
      box,
      leader: leader ? leaderTo(b, box) : null,
    });
    const near = (k: number, tag: string, leader: boolean) => {
      const d = r + k;
      return {
        under: at(
          `under${tag}`,
          { x: b.x - w / 2, y: b.y + d, w, h },
          "middle",
          b.x,
          leader
        ),
        over: at(
          `over${tag}`,
          { x: b.x - w / 2, y: b.y - d - h, w, h },
          "middle",
          b.x,
          leader
        ),
        right: at(
          `right${tag}`,
          { x: b.x + d, y: b.y - h / 2, w, h },
          "start",
          b.x + d,
          leader
        ),
        left: at(
          `left${tag}`,
          { x: b.x - d - w, y: b.y - h / 2, w, h },
          "end",
          b.x - d,
          leader
        ),
      };
    };
    const beside = near(0, "", false);
    // Near the middle, the side away from the sun comes before over and under.
    const away = b.x < 0 ? beside.left : beside.right;
    const toward = b.x < 0 ? beside.right : beside.left;
    const first =
      Math.abs(b.x) < sun * 4
        ? [away, beside.under, beside.over, toward]
        : [beside.under, beside.over, away, toward];
    // Further out, on a leader: a line's height away, then two.
    const out: LabelPlace[] = [];
    const rings: [number, string][] = [
      [h * 1.2, "-out"],
      [h * 2.4, "-far"],
    ];
    for (const [k, tag] of rings) {
      const ring = near(k, tag, true);
      out.push(ring.under, ring.over, ring.right, ring.left);
    }
    // A side already held needs only half the padding a new side asks for
    // (still enough to cover the estimate of a name's width): that margin
    // is what stops a name flicking back and forth as a turn brings a
    // neighbour close and away again.
    const clearOf = (t: LabelPlace, held = false) => {
      const room = grow(t.box, held ? pad / 2 : pad);
      return (
        inside(t.box, bounds) &&
        placed.every((p) => !overlaps(p.box, room)) &&
        obstacles.every((o) => o.index === b.index || !overlaps(o.box, room))
      );
    };
    const tries = [...first, ...out];
    const was = options.previous?.get(b.index);
    const kept = was ? tries.find((t) => t.side === was) : undefined;
    const clear =
      kept && clearOf(kept, true) ? kept : tries.find((t) => clearOf(t));
    if (clear) placed.push(clear);
    else if (b.index === chosen && first[0]) placed.push(first[0]);
  }
  return placed;
}

/** A leader from a planet's edge to the nearest point of its name's box. */
function leaderTo(b: LabelBody, box: Box) {
  const x2 = Math.min(Math.max(b.x, box.x), box.x + box.w);
  const y2 = Math.min(Math.max(b.y, box.y), box.y + box.h);
  const d = Math.hypot(x2 - b.x, y2 - b.y) || 1;
  const from = b.reach + 2;
  return {
    x1: b.x + ((x2 - b.x) / d) * from,
    y1: b.y + ((y2 - b.y) / d) * from,
    x2,
    y2,
  };
}
