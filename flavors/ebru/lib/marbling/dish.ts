/**
 * A test dish: marbling worked on outlines instead of pixels, so the
 * reader's drops and combs cost a few thousand point moves, not a pull.
 * Each ink is a closed outline (a flat list of x, y pairs); every new drop
 * moves every point outside it by the same area-keeping map the sheets use
 * (`marble.ts`, after Jaffer and Lu), so the older inks open into rings
 * round it. A comb moves points along its stroke, falling off with the
 * distance from the nearest tine. Outlines are painted oldest first.
 *
 * Coordinates are the dish's own (its `w` by `h`); nothing here touches
 * the DOM, and nothing allocates per point beyond the outlines themselves.
 */
export type Ink = { hex: string; points: number[] };

export type Dish = { w: number; h: number; inks: Ink[] };

/** Points on a new drop's outline. */
const RING = 72;
/** Longest edge, in dish units, before it is split. */
const EDGE = 9;
/** Most points an outline may hold; past it, edges are left long. */
const MOST = 1400;
/** Most inks in a dish; the oldest goes when a drop would pass it. */
const MOST_INKS = 120;

export function createDish(w: number, h: number): Dish {
  return { w, h, inks: [] };
}

/**
 * Moves every point outside a drop of radius `r` at (cx, cy) outward, as
 * the drop spreads: `C + (P - C) * sqrt(1 + r^2 / |P - C|^2)`.
 */
function spread(points: number[], cx: number, cy: number, r: number) {
  const r2 = r * r;
  for (let i = 0; i < points.length; i += 2) {
    const dx = (points[i] ?? 0) - cx;
    const dy = (points[i + 1] ?? 0) - cy;
    const d2 = dx * dx + dy * dy;
    if (d2 < 1e-9) continue;
    const k = Math.sqrt(1 + r2 / d2);
    points[i] = cx + dx * k;
    points[i + 1] = cy + dy * k;
  }
}

/** Splits long edges so a stretched outline stays smooth. */
function refine(points: number[]): number[] {
  const n = points.length / 2;
  if (n >= MOST) return points;
  const out: number[] = [];
  for (let i = 0; i < n; i++) {
    const x = points[i * 2] ?? 0;
    const y = points[i * 2 + 1] ?? 0;
    const j = (i + 1) % n;
    const nx = points[j * 2] ?? 0;
    const ny = points[j * 2 + 1] ?? 0;
    out.push(x, y);
    const len = Math.hypot(nx - x, ny - y);
    if (len > EDGE && out.length / 2 + (n - i) < MOST) {
      const parts = Math.min(8, Math.ceil(len / EDGE));
      for (let k = 1; k < parts; k++) {
        const t = k / parts;
        out.push(x + (nx - x) * t, y + (ny - y) * t);
      }
    }
  }
  return out;
}

/** A circle's outline, `RING` points, counter-clockwise. */
function ring(cx: number, cy: number, r: number): number[] {
  const points: number[] = [];
  for (let i = 0; i < RING; i++) {
    const a = (i / RING) * Math.PI * 2;
    points.push(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
  }
  return points;
}

/**
 * Lets a drop of `hex` fall at (x, y) and spread to radius `r`. Called again
 * with the same ink and a larger radius, it grows that drop (a drop of r1
 * then of r2 is a drop of sqrt(r1^2 + r2^2)), which is how it is animated.
 */
export function drop(dish: Dish, x: number, y: number, r: number, hex: string) {
  for (const ink of dish.inks) spread(ink.points, x, y, r);
  for (const ink of dish.inks) ink.points = refine(ink.points);
  dish.inks.push({ hex, points: ring(x, y, r) });
  if (dish.inks.length > MOST_INKS) dish.inks.shift();
}

/**
 * Grows the newest drop (at x, y) from radius `from` to `to`: the older
 * inks are pushed out by the area it gained, and its own outline is set at
 * the new radius.
 */
export function grow(
  dish: Dish,
  x: number,
  y: number,
  from: number,
  to: number
) {
  const last = dish.inks.at(-1);
  if (!last || to <= from) return;
  const gained = Math.sqrt(to * to - from * from);
  for (let i = 0; i < dish.inks.length - 1; i++) {
    const ink = dish.inks[i];
    if (ink) spread(ink.points, x, y, gained);
  }
  last.points = ring(x, y, to);
}

/** Smooths outlines after a drop has finished growing. */
export function settle(dish: Dish) {
  for (const ink of dish.inks) ink.points = refine(ink.points);
}

/**
 * Draws a comb of `tines` tines, `gap` apart across the stroke, from
 * (x0, y0) to (x1, y1): every point is carried along the stroke by its
 * length, falling off as `exp(-d / reach)` with its distance d from the
 * nearest tine, and only near the stroke's own length (a hand comb, not a
 * rake the width of the bath).
 */
export function comb(
  dish: Dish,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  tines: number,
  gap: number,
  reach: number
) {
  const dx = x1 - x0;
  const dy = y1 - y0;
  const len = Math.hypot(dx, dy);
  if (len < 1e-6) return;
  const ux = dx / len;
  const uy = dy / len;
  const half = ((tines - 1) * gap) / 2;
  for (const ink of dish.inks) {
    const p = ink.points;
    for (let i = 0; i < p.length; i += 2) {
      const px = (p[i] ?? 0) - x0;
      const py = (p[i + 1] ?? 0) - y0;
      // Along the stroke and across it.
      const along = px * ux + py * uy;
      if (along < -reach * 3 || along > len + reach * 3) continue;
      const across = -px * uy + py * ux;
      if (Math.abs(across) > half + reach * 6) continue;
      // The nearest tine.
      const k = Math.round((across + half) / gap);
      const tine = Math.min(tines - 1, Math.max(0, k)) * gap - half;
      const d = Math.abs(across - tine);
      const ends =
        along < 0
          ? Math.exp(along / reach)
          : along > len
            ? Math.exp((len - along) / reach)
            : 1;
      const z = len * Math.exp(-d / reach) * ends;
      p[i] = (p[i] ?? 0) + ux * z;
      p[i + 1] = (p[i + 1] ?? 0) + uy * z;
    }
  }
  for (const ink of dish.inks) ink.points = refine(ink.points);
}

/**
 * How far, in dish units, a point may sit from the straight edge between
 * its kept neighbours and still be dropped: half the tenth of a unit the
 * path is written to, so what is drawn does not change (at most the
 * antialiasing of a few edge pixels).
 */
const FLAT = 0.05;

/** A number to a tenth, as short as SVG allows ("0.5" as ".5"). */
const short = (tenths: number) =>
  String(tenths / 10).replace(/^(-?)0\./, "$1.");

/**
 * Marks the points of an open run `from`..`to` (inclusive ends kept) that
 * stand more than `FLAT` off the chord between kept points
 * (Ramer-Douglas-Peucker, with a stack rather than recursion).
 */
function keepBent(
  points: readonly number[],
  keep: Uint8Array,
  from: number,
  to: number
) {
  const n = points.length / 2;
  const stack = [from, to];
  while (stack.length) {
    const b = stack.pop() ?? 0;
    const a = stack.pop() ?? 0;
    const ax = points[(a % n) * 2] ?? 0;
    const ay = points[(a % n) * 2 + 1] ?? 0;
    const bx = points[(b % n) * 2] ?? 0;
    const by = points[(b % n) * 2 + 1] ?? 0;
    const len = Math.hypot(bx - ax, by - ay);
    let far = FLAT;
    let at = -1;
    for (let i = a + 1; i < b; i++) {
      const x = points[i * 2] ?? 0;
      const y = points[i * 2 + 1] ?? 0;
      const off =
        len > 1e-9
          ? Math.abs((bx - ax) * (ay - y) - (ax - x) * (by - ay)) / len
          : Math.hypot(x - ax, y - ay);
      if (off > far) {
        far = off;
        at = i;
      }
    }
    if (at < 0) continue;
    keep[at] = 1;
    stack.push(a, at, at, b);
  }
}

/**
 * An outline as an SVG path, to a tenth of a unit: points that lie on the
 * straight edge between their neighbours (within that tenth) are left
 * out, and each point is written as a step from the one before, so the
 * same shape costs about half the bytes in the page.
 */
export function pathOf(points: readonly number[]): string {
  const n = points.length / 2;
  if (n < 3) return "";
  const half = Math.floor(n / 2);
  const keep = new Uint8Array(n);
  keep[0] = 1;
  keep[half] = 1;
  keepBent(points, keep, 0, half);
  keepBent(points, keep, half, n);
  let d = "";
  let px = 0;
  let py = 0;
  for (let i = 0; i < n; i++) {
    if (!keep[i]) continue;
    // Rounded first, then differenced, so the steps never drift.
    const x = Math.round((points[i * 2] ?? 0) * 10);
    const y = Math.round((points[i * 2 + 1] ?? 0) * 10);
    if (!d) d = `M${short(x)} ${short(y)}l`;
    else {
      const dx = short(x - px);
      const dy = short(y - py);
      d += `${d.endsWith("l") || dx.startsWith("-") ? "" : " "}${dx}${dy.startsWith("-") ? "" : " "}${dy}`;
    }
    px = x;
    py = y;
  }
  return `${d}z`;
}

/** A seeded walk over the dish, so the keyboard's drops never stack. */
export function walkAt(dish: Dish, k: number): [number, number] {
  const x = 0.14 + ((k * 0.618034) % 1) * 0.72;
  const y = 0.2 + ((k * 0.381966) % 1) * 0.6;
  return [x * dish.w, y * dish.h];
}

/** A drop's radius for a dish: a fixed share of its shorter side. */
export const dropRadius = (dish: Dish, share = 0.09) =>
  Math.min(dish.w, dish.h) * share;

/**
 * A dish thrown as a recipe: drops at given places, each a ring of ink
 * pushing the ones before it out. Used on the server, so the first paint
 * (and a page with no script) shows the same pattern the hand starts from.
 */
export function thrown(
  w: number,
  h: number,
  drops: readonly { x: number; y: number; r: number; hex: string }[]
): Dish {
  const dish = createDish(w, h);
  for (const d of drops) drop(dish, d.x, d.y, d.r, d.hex);
  return dish;
}
