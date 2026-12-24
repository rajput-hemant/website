import type { Form } from "@/flavors/lens/lib/optics";
import { outline } from "@/flavors/lens/lib/scene/form-geometry";
import {
  aim,
  cameraDistance,
  GLASS_FOV,
  GLASS_SHARE,
  restPose,
  type Pose,
} from "@/flavors/lens/lib/scene/pose";

/**
 * The glass's clear aperture and the title set under it. The glass is a
 * reading glass, so the whole title must sit, magnified, inside it: never
 * across its rim, where the surface turns away, the light bends hard and
 * letters would be pressed to nothing. This module sizes the title and
 * stretches the glass (a long title gets a bar of glass, a short one a
 * round lens) so the magnified title box fits inside the glass's outline,
 * as the camera sees it, at every pose the glass rests in or leans to.
 *
 * Everything is in units of the bench's shorter side (cqmin), so the fit
 * holds at every breakpoint: only the bench's aspect limits the stretch.
 * No DOM and no three.js, so the geometry is testable on its own.
 */

/** How much the glass magnifies across its face; the drawn loupe scales its copy the same. */
export const GLASS_MAG = 1.24;

/** The plate title's line box, in em (its range box: ascent plus descent). */
export const LINE_BOX = 1.3;
/** Line to line, in em, when a title takes two lines. */
export const LINE_STEP = 1;

/** Share of the outline, from the centre, the magnified title may use: the rest is the rim. */
export const CLEAR = 0.88;

/** The most a glass is stretched sideways: a bar of glass, still a lens. */
const STRETCH_MAX = 2.4;
/** The glass may span this share of the bench's width at most. */
const BENCH_SPAN = 0.92;

/**
 * The bench's narrowest width against its height (width / height), by
 * route, across every breakpoint: a phone's home bench is square. The
 * stretch is capped so the glass never runs off the bench.
 */
export const BENCH_ASPECT_MIN: Record<string, number> = {
  index: 1,
  project: 1.55,
  notfound: 1.55,
};

/**
 * The title face's advance per character, in em, measured in the browser
 * for Geist Light at the plate's tracking (-0.045em), then rounded up.
 * Anything not listed counts as wider than any listed glyph.
 */
const ADVANCE: Record<string, number> = {
  " ": 0.21,
  "!": 0.16,
  '"': 0.28,
  "#": 0.44,
  $: 0.58,
  "%": 0.72,
  "&": 0.57,
  "'": 0.12,
  "(": 0.21,
  ")": 0.21,
  "*": 0.39,
  "+": 0.52,
  ",": 0.15,
  "-": 0.37,
  ".": 0.15,
  "/": 0.33,
  ":": 0.24,
  ";": 0.24,
  "?": 0.5,
  "@": 0.87,
  _: 0.51,
  "0": 0.63,
  "1": 0.3,
  "2": 0.58,
  "3": 0.57,
  "4": 0.57,
  "5": 0.58,
  "6": 0.55,
  "7": 0.5,
  "8": 0.56,
  "9": 0.55,
  A: 0.61,
  B: 0.62,
  C: 0.65,
  D: 0.66,
  E: 0.54,
  F: 0.52,
  G: 0.65,
  H: 0.65,
  I: 0.2,
  J: 0.52,
  K: 0.58,
  L: 0.5,
  M: 0.81,
  N: 0.68,
  O: 0.69,
  P: 0.58,
  Q: 0.68,
  R: 0.62,
  S: 0.59,
  T: 0.52,
  U: 0.64,
  V: 0.61,
  W: 0.89,
  X: 0.56,
  Y: 0.54,
  Z: 0.5,
  a: 0.51,
  b: 0.54,
  c: 0.49,
  d: 0.54,
  e: 0.51,
  f: 0.29,
  g: 0.54,
  h: 0.53,
  i: 0.17,
  j: 0.2,
  k: 0.5,
  l: 0.21,
  m: 0.81,
  n: 0.52,
  o: 0.52,
  p: 0.54,
  q: 0.54,
  r: 0.29,
  s: 0.47,
  t: 0.3,
  u: 0.53,
  v: 0.48,
  w: 0.76,
  x: 0.5,
  y: 0.48,
  z: 0.48,
};
const WIDE = 0.95;

/** A line's width in em, a little over what the browser sets. */
export function lineWidth(line: string): number {
  let em = 0;
  for (const c of line) em += ADVANCE[c] ?? WIDE;
  return em * 1.03;
}

/** One line, or the title broken at each of its spaces into two. */
export function lineOptions(title: string): string[][] {
  const options: string[][] = [[title]];
  for (let i = title.indexOf(" "); i > 0; i = title.indexOf(" ", i + 1)) {
    const head = title.slice(0, i).trim();
    const tail = title.slice(i + 1).trim();
    if (head && tail) options.push([head, tail]);
  }
  return options;
}

/** The title block's size in em: its widest line, and its lines' boxes stacked. */
export function blockEm(lines: readonly string[]) {
  return {
    width: Math.max(0, ...lines.map(lineWidth)),
    height: LINE_BOX + Math.max(0, lines.length - 1) * LINE_STEP,
  };
}

/** How the bench sets a title: its lines, their size in cqmin, and the glass's stretch. */
export type TitleFit = { lines: string[]; size: number; stretch: number };

const DISTANCE = cameraDistance(GLASS_SHARE, GLASS_FOV);
/** The glass's radius in cqmin. */
export const GLASS_RADIUS = GLASS_SHARE * 50;

/**
 * The poses the glass takes at the top of the page: at rest, and leaning
 * to each corner of the viewport. The title must fit at every one.
 */
export function restPoses(route: string, twist: number): Pose[] {
  const base = restPose(route, twist);
  const poses = [base];
  for (const x of [-1, 1]) {
    for (const y of [-1, 1]) {
      poses.push(aim(base, 0, x, y, { yaw: 0, pitch: 0, roll: 0 }));
    }
  }
  return poses;
}

const STEPS = 72;

/**
 * The glass's outline as the camera sees it at `pose`, in glass radii (+y
 * up), stretched sideways by `stretch` the way the scene scales the mesh,
 * and drawn in to `clear` of itself toward the centre.
 */
export function silhouette(
  form: Form,
  stretch: number,
  pose: Pose,
  clear = 1
): [number, number][] {
  return Array.from({ length: STEPS }, (_, i) => {
    const theta = (i / STEPS) * Math.PI * 2;
    const r = outline(theta, form.sides, form.round) * clear;
    return projectPoint(
      Math.cos(theta) * r * stretch,
      Math.sin(theta) * r,
      pose
    );
  });
}

function projectPoint(x: number, y: number, pose: Pose): [number, number] {
  const cz = Math.cos(pose.roll);
  const sz = Math.sin(pose.roll);
  const x1 = x * cz - y * sz;
  const y1 = x * sz + y * cz;
  const cy = Math.cos(pose.yaw);
  const sy = Math.sin(pose.yaw);
  const x2 = x1 * cy;
  const z2 = -x1 * sy;
  const cx = Math.cos(pose.pitch);
  const sx = Math.sin(pose.pitch);
  const y3 = y1 * cx - z2 * sx;
  const z3 = y1 * sx + z2 * cx;
  const k = DISTANCE / Math.max(1e-3, DISTANCE - z3);
  return [x2 * k, y3 * k];
}

/** Whether a point lies inside a closed polygon (even-odd rule). */
export function inside(
  polygon: readonly [number, number][],
  x: number,
  y: number
): boolean {
  let hit = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const [xi, yi] = polygon[i] ?? [0, 0];
    const [xj, yj] = polygon[j] ?? [0, 0];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) {
      hit = !hit;
    }
  }
  return hit;
}

/**
 * Whether a box centred on the glass's centre, `halfW` by `halfH` glass
 * radii, lies inside `polygon`: its corners and points along every edge.
 */
export function boxInside(
  polygon: readonly [number, number][],
  halfW: number,
  halfH: number
): boolean {
  const n = 8;
  for (let i = 0; i <= n; i++) {
    const t = -1 + (2 * i) / n;
    if (
      !inside(polygon, t * halfW, halfH) ||
      !inside(polygon, t * halfW, -halfH) ||
      !inside(polygon, halfW, t * halfH) ||
      !inside(polygon, -halfW, t * halfH)
    ) {
      return false;
    }
  }
  return true;
}

/** The magnified title box, in glass radii, for `lines` set at `size` cqmin. */
export function titleBox(lines: readonly string[], size: number) {
  const { width, height } = blockEm(lines);
  const scale = (GLASS_MAG * size) / GLASS_RADIUS / 2;
  return { halfW: width * scale, halfH: height * scale };
}

/** Whether `lines` at `size` fit the clear aperture of `form` stretched by `stretch`. */
export function fits(
  lines: readonly string[],
  size: number,
  form: Form,
  stretch: number,
  poses: readonly Pose[]
): boolean {
  const { halfW, halfH } = titleBox(lines, size);
  return poses.every((pose) =>
    boxInside(silhouette(form, stretch, pose, CLEAR), halfW, halfH)
  );
}

/** The widest the glass may be stretched on a route's bench. */
export function stretchLimit(route: string): number {
  const aspect = BENCH_ASPECT_MIN[route] ?? 1;
  return Math.min(STRETCH_MAX, (BENCH_SPAN * aspect) / GLASS_SHARE);
}

/** The largest size, in cqmin, at which `lines` fit; 0 if none. */
function largest(
  lines: readonly string[],
  form: Form,
  stretch: number,
  poses: readonly Pose[]
): number {
  let lo = 0;
  let hi = GLASS_RADIUS;
  for (let i = 0; i < 14; i++) {
    const mid = (lo + hi) / 2;
    if (fits(lines, mid, form, stretch, poses)) lo = mid;
    else hi = mid;
  }
  return lo;
}

const memo = new Map<string, TitleFit>();

/**
 * Sets a title under the glass: one line or two (broken at a space, only
 * when that sets it clearly larger), as large as fits, and the glass as
 * round as it can be for that size. Deterministic, so the server's drawn
 * poster and the live glass agree.
 */
export function fitTitle(title: string, form: Form, route: string): TitleFit {
  const key = `${route}|${form.sides}|${form.round}|${form.twist}|${title}`;
  const known = memo.get(key);
  if (known) return known;
  const poses = restPoses(route, form.twist);
  const limit = stretchLimit(route);
  let best: TitleFit = { lines: [title], size: 0, stretch: 1 };
  for (const lines of lineOptions(title)) {
    const top = largest(lines, form, limit, poses);
    // The roundest glass that sets this option within 3% of its largest.
    let lo = 1;
    let hi = limit;
    for (let i = 0; i < 10; i++) {
      const mid = (lo + hi) / 2;
      if (largest(lines, form, mid, poses) >= top * 0.97) hi = mid;
      else lo = mid;
    }
    const stretch = Math.round(hi * 1000) / 1000;
    const size = Math.floor(largest(lines, form, stretch, poses) * 100) / 100;
    // A second line only when it sets the title at least an eighth larger.
    const better =
      best.size === 0 ||
      size > best.size * (lines.length > best.lines.length ? 1.125 : 1);
    if (better) best = { lines, size, stretch };
  }
  memo.set(key, best);
  return best;
}

/**
 * Whether a box centred at (`cx`, `cy`), `halfW` by `halfH` glass radii,
 * lies inside `polygon`: its corners and points along every edge.
 */
export function boxInsideAt(
  polygon: readonly [number, number][],
  cx: number,
  cy: number,
  halfW: number,
  halfH: number
): boolean {
  const n = 8;
  for (let i = 0; i <= n; i++) {
    const t = -1 + (2 * i) / n;
    if (
      !inside(polygon, cx + t * halfW, cy + halfH) ||
      !inside(polygon, cx + t * halfW, cy - halfH) ||
      !inside(polygon, cx + halfW, cy + t * halfH) ||
      !inside(polygon, cx - halfW, cy + t * halfH)
    ) {
      return false;
    }
  }
  return true;
}

/** An engraved address's preferred size, in cqmin (the bench caps it at 12px). */
export const ADDRESS_SIZE = 2.3;
/** The smallest an address is engraved, in cqmin, before it is shortened or left off. */
export const ADDRESS_MIN = 1.6;
/** The mono face's advance per character, in em, with the address's 0.04em tracking. */
const MONO_ADVANCE = 0.64;
/** Clear space between the title's box and an address's, in glass radii. */
const ADDRESS_GAP = 0.04;

/**
 * An address as it may be engraved, longest first: whole, then its host
 * and last path segment (`github.com/…/infinitunes`). Never the host
 * alone: a shared host (`github.com`) does not name the work.
 */
export function addressOptions(address: string): string[] {
  const slash = address.indexOf("/");
  if (slash < 0) return [address];
  const host = address.slice(0, slash);
  const parts = address
    .slice(slash + 1)
    .split("/")
    .filter(Boolean);
  const options = [address];
  const last = parts.at(-1);
  if (parts.length > 1 && last) options.push(`${host}/…/${last}`);
  return options;
}

/**
 * One engraved address: the text set (perhaps shortened), its size in
 * cqmin, its centre's offset below the glass's centre in cqmin (negative
 * above) and which of the plate's addresses it is (`of`).
 */
export type AddressFit = { text: string; size: number; y: number; of: number };

/**
 * Sets a plate's addresses (its site, then its source) above and below its
 * title, each wholly inside the glass's clear aperture at every rest pose,
 * clear of the title: as large as it may be up to `ADDRESS_SIZE`, shortened
 * when it will not fit whole at `ADDRESS_MIN`, left off when it will not
 * fit shortened. A plate's only address may take either side. Deterministic,
 * so the drawn poster and the live glass agree.
 */
export function fitAddresses(
  addresses: readonly string[],
  title: TitleFit,
  form: Form,
  route: string
): AddressFit[] {
  if (addresses.length === 0) return [];
  const poses = restPoses(route, form.twist);
  const outlines = poses.map((pose) =>
    silhouette(form, title.stretch, pose, CLEAR)
  );
  const block = titleBox(title.lines, title.size);
  const placed: AddressFit[] = [];
  const pairs = addresses.slice(0, 2);
  pairs.forEach((address, i) => {
    const sides = pairs.length === 1 ? [1, -1] : [i === 0 ? 1 : -1];
    // Whole on either side before shortened on either.
    for (const [up, text] of addressOptions(address).flatMap((option) =>
      sides.map((side): [number, string] => [side, option])
    )) {
      const chars = [...text].length;
      for (let tenth = 0; ; tenth++) {
        const size = ADDRESS_SIZE - tenth * 0.1;
        if (size < ADDRESS_MIN - 1e-9) break;
        const scale = (GLASS_MAG * size) / GLASS_RADIUS / 2;
        const halfW = chars * MONO_ADVANCE * 1.03 * scale;
        const halfH = LINE_BOX * scale;
        // Every centre, outward from the title, where the line sits inside.
        let first = -1;
        let last = -1;
        for (let k = 0; k <= 60; k++) {
          const c = block.halfH + ADDRESS_GAP + halfH + k * 0.01;
          if (c + halfH > 1) break;
          const fits = outlines.every((outline) =>
            boxInsideAt(outline, 0, up * c, halfW, halfH)
          );
          if (fits) {
            if (first < 0) first = c;
            last = c;
          } else if (first >= 0) break;
        }
        if (first >= 0) {
          const c = (first + last) / 2;
          placed.push({
            of: i,
            text,
            size: Math.round(size * 100) / 100,
            y: Math.round(((-up * c * GLASS_RADIUS) / GLASS_MAG) * 100) / 100,
          });
          return;
        }
      }
    }
  });
  return placed;
}
