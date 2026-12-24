import { GENERA, reachX, reachY, type Cloud, type Etage } from "./cloud";

/**
 * The plate's frames: the stage on a wide screen (2:1), standing on a
 * phone or beside a list (4:5), and the square of a plate in the register.
 * The ascent's window (4:5) is the one frame not composed for its cloud:
 * it is drawn at the altimeter's own scale (`ASCENT_KM`). Every frame is
 * 1000 units tall; x runs right and v runs down, as in SVG.
 */
export type Shape = "wide" | "tall" | "plate" | "ascent";

export const ASPECT: Record<Shape, number> = {
  wide: 2,
  tall: 0.8,
  plate: 1,
  ascent: 0.8,
};

export const FRAME_H = 1000;

export const frameWidth = (shape: Shape) => FRAME_H * ASPECT[shape];

/**
 * Where a cloud sits in a frame: `u = ox + x * scale`, `v = oy - y * scale`
 * for a point at x km across and y km up. The live sky places its volume
 * with the same numbers, so the plate, the letters and the scene agree.
 */
export type Fit = {
  w: number;
  h: number;
  scale: number;
  ox: number;
  oy: number;
};

/** The clear margins of a frame, as fractions: the altitude scale is on the left. */
const MARGIN: Record<Shape, { x: number; top: number; bottom: number }> = {
  wide: { x: 0.12, top: 0.15, bottom: 0.17 },
  tall: { x: 0.13, top: 0.16, bottom: 0.18 },
  plate: { x: 0.12, top: 0.16, bottom: 0.16 },
  ascent: { x: 0.05, top: 0.05, bottom: 0.05 },
};

/**
 * The ascent's scale: a kilometre of air is this share of the window's
 * height, on the altimeter's tape and for every cloud in the window, so a
 * cloud's base and summit sit at their readings. The column's CSS draws
 * the tape at the same measure (`--km`).
 */
export const ASCENT_KM = 0.075;

/** The share of the ascent's window the tape and its rings take, on the left. */
export const ASCENT_TAPE = 0.13;

/** The middle of a cloud, km: where the climb meets it (`levelOf`). */
const middleOf = (c: Pick<Cloud, "base" | "top">) => (c.base + c.top) / 2;

/** Low clouds sit low in the frame, high ones high: the plate's composition. */
const CENTRE_BY_ETAGE: Record<Etage, number> = {
  low: 0.58,
  middle: 0.5,
  high: 0.4,
  towering: 0.5,
};

/**
 * Fits a cloud to a frame whole, with room on every side for the wind to
 * carry it and for its letters. It is never cropped, in any frame.
 */
export function fitCloud(
  cloud: Pick<Cloud, "box" | "genus" | "base" | "top">,
  shape: Shape
): Fit {
  const w = frameWidth(shape);
  const h = FRAME_H;
  if (shape === "ascent") {
    // True to the tape: the cloud's middle on the reading line (mid-window)
    // when the altimeter reads it; the climb moves it from there. It is
    // centred in the room right of the tape, and a cloud wider than that
    // room at the tape's scale (a storm's anvil) is drawn at a smaller
    // scale that the tape takes on with it in hand (`ascentZoom`), so it
    // is framed whole, never covers the tape, and still stands between its
    // base and summit readings.
    const left = w * ASCENT_TAPE;
    const room = w - left - w * MARGIN.ascent.x;
    const bw = Math.max(0.05, cloud.box.x1 - cloud.box.x0);
    const scale = Math.min(h * ASCENT_KM, room / bw);
    const cx = (cloud.box.x0 + cloud.box.x1) / 2;
    return {
      w,
      h,
      scale,
      ox: left + room / 2 - cx * scale,
      oy: h / 2 + middleOf(cloud) * scale,
    };
  }
  const m = MARGIN[shape];
  const bw = Math.max(0.05, cloud.box.x1 - cloud.box.x0);
  const bh = Math.max(0.05, cloud.box.y1 - cloud.box.y0);
  const availW = w * (1 - m.x * 2);
  const availH = h * (1 - m.top - m.bottom);
  const scale = Math.min(availW / bw, availH / bh);
  const cx = (cloud.box.x0 + cloud.box.x1) / 2;
  const cy = (cloud.box.y0 + cloud.box.y1) / 2;
  const half = (bh * scale) / 2;
  const want = h * CENTRE_BY_ETAGE[GENERA[cloud.genus].etage];
  const placed = Math.min(
    h * (1 - m.bottom) - half,
    Math.max(h * m.top + half, want)
  );
  // A low, wide cloud is drawn small: lower it toward the foot of the
  // frame so the ground stays a strip, not a band, while the cloud keeps
  // its bottom margin.
  const groundAt = h * (1 - m.bottom * 0.6);
  const v = Math.max(
    placed,
    Math.min(groundAt - cy * scale, h * (1 - m.bottom) - half)
  );
  return { w, h, scale, ox: w / 2 - cx * scale, oy: v + cy * scale };
}

/**
 * The ascent's zoom for a cloud: 1 when it fits the window at the tape's
 * scale, less for one wider than the room (a storm's anvil). The cloud is
 * never shrunk against the tape: with it in hand the tape zooms out by
 * the same share, so its base and summit still sit at their readings.
 */
export function ascentZoom(
  cloud: Pick<Cloud, "box" | "genus" | "base" | "top">
): number {
  return fitCloud(cloud, "ascent").scale / (FRAME_H * ASCENT_KM);
}

export const toU = (f: Fit, x: number) => f.ox + x * f.scale;
export const toV = (f: Fit, y: number) => f.oy - y * f.scale;

/* ----------------------------------------------------------------------- */

/** A lettered part of the cloud, as an observer marks a sketch. */
export type Part = { letter: string; name: string };

export type Anchor = {
  letter: string;
  x: number;
  y: number;
  /** The direction its letter would rather sit in, radians (v down). */
  prefer: number;
};

export type Label = {
  letter: string;
  /** The anchor, in frame units. */
  ax: number;
  ay: number;
  /** The letter's centre, in frame units and as fractions of the frame. */
  x: number;
  y: number;
  u: number;
  v: number;
  /** The leader, from near the anchor to the letter's ring. */
  leader: readonly [readonly [number, number], readonly [number, number]];
};

/** The cloud's distinctive part, after its summit and its base. */
export function featureOf(c: Pick<Cloud, "genus" | "species">): string {
  switch (c.genus) {
    case "cumulonimbus":
      return c.species === "capillatus" ? "Fibrous anvil" : "Anvil";
    case "cirrus":
      return c.species === "uncinus" ? "Hook" : "Streak";
    case "altocumulus":
      if (c.species === "lenticularis") return "Lens";
      return c.species === "castellanus" ? "Turret" : "Cell";
    case "stratocumulus":
      return c.species === "castellanus" ? "Turret" : "Roll";
    case "cumulus":
      return c.species === "congestus" ? "Rising head" : "Flank";
    case "stratus":
      return c.species === "fractus" ? "Fragment" : "Veil";
  }
}

/** The three marked parts: a summit, b base, c its feature. */
export function partsOf(c: Pick<Cloud, "genus" | "species">): Part[] {
  return [
    { letter: "a", name: "Summit" },
    { letter: "b", name: "Base" },
    { letter: "c", name: featureOf(c) },
  ];
}

/** Where each part is, in frame units. */
export function anchorsOf(cloud: Cloud, fit: Fit): Anchor[] {
  const { puffs } = cloud;
  if (puffs.length === 0) return [];
  let summit = puffs[0];
  let right = puffs[0];
  let low = puffs[0];
  for (const p of puffs) {
    if (!summit || p.y + reachY(p) > summit.y + reachY(summit)) summit = p;
    if (!right || p.x + reachX(p) > right.x + reachX(right)) right = p;
    if (!low || p.y - reachY(p) < low.y - reachY(low)) low = p;
  }
  if (!summit || !right || !low) return [];
  // The summit: the top of the highest mass, a little inside its crown.
  const top: Anchor = {
    letter: "a",
    x: toU(fit, summit.x),
    y: toV(fit, summit.y + reachY(summit) * 0.86),
    prefer: -Math.PI / 2,
  };
  // The base: under the middle of the cloud, at its lowest edge.
  const mid = (cloud.box.x0 + cloud.box.x1) / 2;
  const base: Anchor = {
    letter: "b",
    x: toU(fit, mid + (low.x - mid) * 0.35),
    y: toV(fit, cloud.base + (cloud.top - cloud.base) * 0.03),
    prefer: Math.PI / 2,
  };
  // The feature, on the downwind (right) side unless the genus says where.
  let fx = right.x + reachX(right) * 0.82;
  let fy = right.y;
  if (cloud.genus === "cirrus") {
    // A hook is the last tuft; a streak, the end of the longest.
    const tufts = puffs.filter((p) => p.ry > 0.11 && p.rx < 0.3);
    const tuft = tufts[tufts.length - 1];
    if (cloud.species === "uncinus" && tuft) {
      fx = tuft.x;
      fy = tuft.y;
    }
  } else if (
    cloud.genus === "altocumulus" &&
    cloud.species !== "lenticularis"
  ) {
    // A turret or a cell: the tallest of the front row.
    let best = puffs[0];
    for (const p of puffs) if (!best || p.ry > best.ry) best = p;
    if (best && cloud.species === "castellanus") {
      fx = best.x + best.rx * 0.6;
      fy = best.y + best.ry * 0.5;
    }
  } else if (cloud.genus === "cumulus" && cloud.species === "congestus") {
    // A rising head: the highest that is not the summit's own.
    let head: (typeof puffs)[number] | undefined;
    for (const p of puffs) {
      if (Math.abs(p.x - summit.x) < summit.rx * 0.9) continue;
      if (!head || p.y + reachY(p) > head.y + reachY(head)) head = p;
    }
    if (head) {
      fx = head.x + reachX(head) * 0.6 * Math.sign(head.x - summit.x);
      fy = head.y + reachY(head) * 0.55;
    }
  }
  const feature: Anchor = {
    letter: "c",
    x: toU(fit, fx),
    y: toV(fit, fy),
    prefer: 0,
  };
  return [top, base, feature];
}

const DIRECTIONS = 16;

export type Rect = { x0: number; y0: number; x1: number; y1: number };

/**
 * Sets each lettered ring clear of its own part, as near the way it
 * prefers as it can: inside the frame with a margin, clear of every other
 * ring, every anchor and every keep-out (the altitude scale), and nearer
 * its own anchor than any other by a clear margin, so a letter never reads
 * as another part's. It would rather sit in clear sky than on the cloud
 * (`onCloud`), and gives that up only when nothing else fits.
 */
export function placeLabels(
  anchors: readonly Anchor[],
  width: number,
  height: number,
  diameter: number,
  options: {
    avoid?: readonly Rect[];
    onCloud?: (x: number, y: number) => boolean;
  } = {}
): Label[] {
  const r = diameter / 2;
  const pad = diameter * 0.18;
  const margin = diameter * 0.35;
  const avoid = options.avoid ?? [];
  const placed: Label[] = [];

  const fits = (a: Anchor, x: number, y: number, sky: boolean) => {
    if (x - r < margin || x + r > width - margin) return false;
    if (y - r < margin || y + r > height - margin) return false;
    for (const box of avoid) {
      if (x + r > box.x0 && x - r < box.x1 && y + r > box.y0 && y - r < box.y1)
        return false;
    }
    for (const l of placed) {
      if (Math.hypot(l.x - x, l.y - y) < diameter + pad) return false;
    }
    const own = Math.hypot(a.x - x, a.y - y);
    for (const other of anchors) {
      if (other === a) continue;
      const d = Math.hypot(other.x - x, other.y - y);
      if (d < r + pad) return false;
      if (d <= own * 1.2) return false;
    }
    if (sky && options.onCloud?.(x, y)) return false;
    return true;
  };

  const search = (a: Anchor, sky: boolean): [number, number] | null => {
    for (const gap of [1.1, 1.6, 2.2, 3, 4]) {
      const dist = r + gap * diameter * 0.5;
      const candidates: { angle: number; cost: number }[] = [];
      for (let i = 0; i < DIRECTIONS; i++) {
        const angle = (i / DIRECTIONS) * Math.PI * 2;
        let turn = Math.abs(angle - a.prefer) % (Math.PI * 2);
        if (turn > Math.PI) turn = Math.PI * 2 - turn;
        candidates.push({ angle, cost: turn });
      }
      candidates.sort((p, q) => p.cost - q.cost);
      for (const c of candidates) {
        const x = a.x + Math.cos(c.angle) * dist;
        const y = a.y + Math.sin(c.angle) * dist;
        if (fits(a, x, y, sky)) return [x, y];
      }
    }
    return null;
  };

  for (const a of anchors) {
    const best = search(a, true) ?? search(a, false);
    // Nothing fits (a tiny frame): sit above the anchor, clamped inside.
    const [x, y] = best ?? [
      Math.min(width - margin - r, Math.max(margin + r, a.x)),
      Math.min(height - margin - r, Math.max(margin + r, a.y - diameter * 1.2)),
    ];
    const len = Math.hypot(x - a.x, y - a.y) || 1;
    const ex = x - ((x - a.x) / len) * r;
    const ey = y - ((y - a.y) / len) * r;
    placed.push({
      letter: a.letter,
      ax: a.x,
      ay: a.y,
      x,
      y,
      u: x / width,
      v: y / height,
      leader: [
        [
          a.x + ((x - a.x) / len) * diameter * 0.12,
          a.y + ((y - a.y) / len) * diameter * 0.12,
        ],
        [ex, ey],
      ],
    });
  }
  return placed;
}

/** A ring's diameter in frame units, per frame (the CSS sizes match). */
export const LETTER: Record<Shape, number> = {
  wide: 50,
  tall: 48,
  plate: 44,
  ascent: 48,
};

/** The altitude scale's strip on the left of the stage, kept clear of letters. */
export const SCALE_STRIP: Record<Shape, number> = {
  wide: 0.085,
  tall: 0.12,
  plate: 0.1,
  ascent: 0.12,
};

/** Is a point (frame units) inside one of the cloud's masses, padded a little? */
export function insideCloud(cloud: Cloud, fit: Fit, u: number, v: number) {
  const x = (u - fit.ox) / fit.scale;
  const y = (fit.oy - v) / fit.scale;
  for (const p of cloud.puffs) {
    const dx = x - p.x;
    const dy = y - p.y;
    const c = Math.cos(p.a);
    const s = Math.sin(p.a);
    const lx = dx * c + dy * s;
    const ly = -dx * s + dy * c;
    const e = (lx / (p.rx * 1.12)) ** 2 + (ly / (p.ry * 1.12)) ** 2;
    if (e < 1) return true;
  }
  return false;
}

/** The lettered parts of a cloud in one frame. */
export function labelsFor(cloud: Cloud, shape: Shape): Label[] {
  const fit = fitCloud(cloud, shape);
  // Never under the ground: a ring the horizon would cut sits above it.
  const ground = toV(fit, 0);
  const below: Rect[] =
    ground < fit.h ? [{ x0: 0, y0: ground, x1: fit.w, y1: fit.h }] : [];
  return placeLabels(anchorsOf(cloud, fit), fit.w, fit.h, LETTER[shape], {
    avoid: [
      { x0: 0, y0: 0, x1: fit.w * SCALE_STRIP[shape], y1: fit.h },
      ...below,
    ],
    onCloud: (u, v) => insideCloud(cloud, fit, u, v),
  });
}

/**
 * How far up through the cloud a label's anchor is, 0 at the base and 1 at
 * the summit: the live sky leans each height by its own share of the wind
 * (the shader's `h`), so a letter rides with the part it names.
 */
export function riseOf(
  cloud: Pick<Cloud, "box" | "genus" | "base" | "top">,
  shape: Shape,
  label: Pick<Label, "ay">
): number {
  const fit = fitCloud(cloud, shape);
  const y = (fit.oy - label.ay) / fit.scale;
  const h = (y - cloud.base) / Math.max(cloud.top - cloud.base, 0.1);
  return Math.min(1, Math.max(0, h));
}

/** One tick of a plate's altitude axis, in frame units. */
export type Tick = { km: number; v: number; major: boolean };

export type Axis = {
  /** The axis line's x, and its top and bottom v. */
  x: number;
  v0: number;
  v1: number;
  ticks: Tick[];
  /** The cloud's base and summit on the axis. */
  base: number;
  top: number;
  /** The ground (0 km), when it is in the frame. */
  ground: number | null;
};

const STEPS = [0.1, 0.2, 0.25, 0.5, 1, 2, 2.5, 5];

/**
 * The altitude axis in a plate's margin, true to the plate's own scale:
 * kilometres up from the observer, ticked at a round step that gives five
 * to nine labels, the cloud's base and summit bracketed on it, and the
 * ground drawn across when the frame reaches down to it.
 */
export function axisFor(cloud: Cloud, shape: Shape): Axis {
  const fit = fitCloud(cloud, shape);
  const v0 = fit.h * 0.06;
  const v1 = fit.h * 0.94;
  const lowKm = (fit.oy - v1) / fit.scale;
  const highKm = (fit.oy - v0) / fit.scale;
  const span = highKm - lowKm;
  const step = STEPS.find((s) => span / s <= 9) ?? 5;
  const ticks: Tick[] = [];
  const first = Math.ceil(Math.max(0, lowKm) / (step / 2));
  for (let i = first; i * (step / 2) <= highKm + 1e-9; i++) {
    const km = Math.round(i * (step / 2) * 1000) / 1000;
    ticks.push({ km, v: toV(fit, km), major: i % 2 === 0 });
  }
  const groundV = toV(fit, 0);
  return {
    x: fit.w * SCALE_STRIP[shape] * 0.78,
    v0,
    v1,
    ticks,
    base: toV(fit, cloud.base),
    top: toV(fit, cloud.top),
    ground: groundV < fit.h ? groundV : null,
  };
}

/** "0.5", "2", "10": a tick's label. */
export const tickText = (km: number) =>
  Number.isInteger(km) ? String(km) : String(Math.round(km * 100) / 100);
