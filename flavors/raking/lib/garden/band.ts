import { hull } from "./drawing";
import {
  BAND,
  ellipseDistance,
  fieldDistance,
  PITCH,
  ringCrests,
  type Footprint,
} from "./field";
import { hashString, sequence } from "./hash";
import type { Placed } from "./layout";
import type { Stone } from "./stones";
import { surfacePoint } from "./surface";

/**
 * The garden as a handscroll's band: seen from straight above, the gravel
 * raked in long rows that run the length of the scroll and part round
 * each stone in rings. Drawn in the band's own pixels (`width` by
 * `height`), so it lines up with the panels below it at any length.
 */
export type BandStone = {
  /** The stone's place in the catalogue. */
  index: number;
  /** Plan silhouette and its sunlit top, closed paths. */
  outline: string;
  top: string;
  /** Height in band pixels, for the length of its shadow. */
  rise: number;
  /** Centre, band pixels. */
  x: number;
  y: number;
  /** Widest half-axis, band pixels. */
  r: number;
};

/**
 * What a stretch of the band holds besides plain rows, one per panel: a
 * raking pattern of its own (waves, a chequer, a slant), an island of moss,
 * rings raked round nothing (a pool), or the rake itself left lying.
 */
export type BandFeatureKind =
  "waves" | "checker" | "slant" | "moss" | "pool" | "rake";

export type BandFeature = {
  kind: BandFeatureKind;
  /** The stretch along the band it takes, 0..1. */
  from: number;
  to: number;
  /** A mark cut in the gravel at the stretch's foot: a part's numeral. */
  mark?: string | undefined;
};

/** An island in the gravel: moss, or the pebble a pool is raked round. */
export type BandIsland = {
  kind: "moss" | "pool";
  outline: string;
  /** Clumps on the moss, as circles: x, y, radius. */
  clumps: [number, number, number][];
  x: number;
  y: number;
};

/** The rake left lying on the rows: handle, head and teeth, closed paths. */
export type BandTool = {
  handle: string;
  head: string;
  teeth: string;
  /** Height above the gravel in band pixels, for its shadow. */
  rise: number;
};

export type BandMark = { x: number; y: number; text: string };

export type Band = {
  width: number;
  height: number;
  /** Pixels per metre of gravel. */
  scale: number;
  rows: string[];
  rings: string[];
  stones: BandStone[];
  islands: BandIsland[];
  tools: BandTool[];
  marks: BandMark[];
};

/** The band shows this much gravel from its top edge to its foot. */
export const BAND_DEPTH_M = 1.3;

export type BandPlacement = {
  stone: Stone;
  /** Centre along the band, 0..1. */
  along: number;
  /** Centre across the band, 0 (top) to 1 (foot). */
  across?: number;
};

const r1 = (n: number) => Math.round(n * 10) / 10;

function pathOf(points: readonly (readonly [number, number])[]): string {
  if (points.length === 0) return "";
  let d = "";
  points.forEach(([x, y], i) => {
    d += `${i === 0 ? "M" : "L"}${r1(x)} ${r1(y)}`;
  });
  return `${d}Z`;
}

/** Where a ray from a footprint's centre meets the given distance from its edge. */
function rayToLevel(s: Footprint, ux: number, uz: number, level: number) {
  let lo = 0;
  let hi = Math.max(s.rx, s.rz) + level + 0.2;
  for (let k = 0; k < 24; k++) {
    const mid = (lo + hi) / 2;
    if (ellipseDistance(s, s.x + ux * mid, s.z + uz * mid) < level) lo = mid;
    else hi = mid;
  }
  return (lo + hi) / 2;
}

/** The stone seen from above: its outline and the part the sun tops. */
function plan(stone: Placed, scale: number) {
  const out: [number, number, number] = [0, 0, 0];
  const all: [number, number][] = [];
  const upper: [number, number][] = [];
  for (let i = 0; i <= 8; i++) {
    const dy = i / 8;
    const ring = Math.sqrt(Math.max(0, 1 - dy * dy));
    for (let k = 0; k < 40; k++) {
      const a = (k / 40) * Math.PI * 2;
      surfacePoint(stone, Math.cos(a) * ring, dy, Math.sin(a) * ring, out);
      const p: [number, number] = [out[0] * scale, out[2] * scale];
      all.push(p);
      if (dy >= 0.55) upper.push(p);
    }
  }
  return { outline: pathOf(hull(all)), top: pathOf(hull(upper)) };
}

const PATTERNS: ReadonlySet<BandFeatureKind> = new Set([
  "waves",
  "checker",
  "slant",
]);

const clamp01 = (n: number) => Math.min(1, Math.max(0, n));

/** A straight segment clipped to a rectangle (Liang and Barsky), or null. */
function clipSegment(
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  left: number,
  top: number,
  right: number,
  bottom: number
): string | null {
  const dx = x1 - x0;
  const dy = y1 - y0;
  let t0 = 0;
  let t1 = 1;
  const edges: [number, number][] = [
    [-dx, x0 - left],
    [dx, right - x0],
    [-dy, y0 - top],
    [dy, bottom - y0],
  ];
  for (const [p, q] of edges) {
    if (p === 0) {
      if (q < 0) return null;
      continue;
    }
    const t = q / p;
    if (p < 0) t0 = Math.max(t0, t);
    else t1 = Math.min(t1, t);
    if (t0 > t1) return null;
  }
  return `M${r1(x0 + dx * t0)} ${r1(y0 + dy * t0)}L${r1(x0 + dx * t1)} ${r1(y0 + dy * t1)}`;
}

/**
 * One stretch's own raking, in band pixels between `left` and `right`:
 * parallel waves, a chequer of short rows turned alternately (ichimatsu),
 * or rows on a slant.
 */
function pattern(
  kind: BandFeatureKind,
  left: number,
  right: number,
  height: number,
  pitch: number
): string[] {
  const top = pitch * 0.5;
  const bottom = height - pitch * 0.5;
  const out: string[] = [];
  if (kind === "waves") {
    const amp = pitch * 0.42;
    const wave = pitch * 9;
    for (let y = pitch; y < height - pitch * 0.25; y += pitch) {
      let d = "";
      for (let x = left; x <= right; x += 3) {
        const yy = y + amp * Math.sin(((x - left) / wave) * Math.PI * 2);
        d += `${d ? "L" : "M"}${r1(x)} ${r1(yy)}`;
      }
      out.push(d);
    }
  } else if (kind === "checker") {
    const side = pitch * 4;
    for (let j = 0; top + j * side < bottom; j++) {
      const cy = top + j * side;
      for (let i = 0; left + i * side < right; i++) {
        const cx = left + i * side;
        const cr = Math.min(right, cx + side);
        const cb = Math.min(bottom, cy + side);
        let d = "";
        for (let n = 0; n < 4; n++) {
          if ((i + j) % 2 === 0) {
            const y = cy + (n + 0.5) * pitch;
            if (y < cb) d += `M${r1(cx + 1.5)} ${r1(y)}H${r1(cr - 1.5)}`;
          } else {
            const x = cx + (n + 0.5) * pitch;
            if (x < cr) d += `M${r1(x)} ${r1(cy + 1.5)}V${r1(cb - 1.5)}`;
          }
        }
        if (d) out.push(d);
      }
    }
  } else if (kind === "slant") {
    // Rows at 30 degrees, a pitch apart across their own direction.
    const ux = Math.cos(Math.PI / 6);
    const uy = -Math.sin(Math.PI / 6);
    const step = pitch / ux;
    const reach = height / Math.abs(uy) + 2;
    for (let x = left - height * (ux / -uy); x < right; x += step) {
      const seg = clipSegment(
        x,
        bottom,
        x + ux * reach,
        bottom + uy * reach,
        left,
        top,
        right,
        bottom
      );
      if (seg) out.push(seg);
    }
  }
  return out;
}

/** A soft, lobed outline just inside an ellipse, closed. */
function islandOutline(
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  seed: number
): string {
  const pts: [number, number][] = [];
  for (let k = 0; k < 48; k++) {
    const a = (k / 48) * Math.PI * 2;
    const lobe =
      0.93 + 0.04 * Math.sin(a * 3 + seed) + 0.03 * Math.sin(a * 5 + seed * 2);
    pts.push([cx + Math.cos(a) * rx * lobe, cy + Math.sin(a) * ry * lobe]);
  }
  return pathOf(pts);
}

/** A rectangle turned by `angle` about (cx, cy), closed. */
function bar(
  cx: number,
  cy: number,
  length: number,
  thick: number,
  angle: number
): string {
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  const hl = length / 2;
  const ht = thick / 2;
  const corners: [number, number][] = [
    [-hl, -ht],
    [hl, -ht],
    [hl, ht],
    [-hl, ht],
  ];
  return pathOf(
    corners.map(([x, y]) => [cx + x * c - y * s, cy + x * s + y * c])
  );
}

/** The rake, lying with its head at (x, y), in band pixels per metre. */
function rakeTool(x: number, y: number, scale: number): BandTool {
  const angle = -0.2;
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  const handle = 1.5 * scale;
  const headLength = 0.46 * scale;
  // The handle runs back from the head's middle.
  const hx = x - c * (handle / 2);
  const hy = y - s * (handle / 2);
  // The head lies across the handle; the teeth point away from it.
  const across = angle + Math.PI / 2;
  const teeth: string[] = [];
  const count = 7;
  for (let i = 0; i < count; i++) {
    const t = (i / (count - 1) - 0.5) * headLength * 0.9;
    const tx = x + Math.cos(across) * t + c * 0.035 * scale;
    const ty = y + Math.sin(across) * t + s * 0.035 * scale;
    teeth.push(bar(tx, ty, 0.05 * scale, 0.014 * scale, angle));
  }
  return {
    handle: bar(hx, hy, handle, 0.03 * scale, angle),
    head: bar(x, y, headLength, 0.045 * scale, across),
    teeth: teeth.join(""),
    rise: r1(0.045 * scale),
  };
}

/**
 * Draws the band: `width` by `height` pixels, with each placed stone at its
 * share of the length, and each feature on its own stretch. Deterministic,
 * pure, and safe to run on the server.
 */
export function drawBand(
  width: number,
  height: number,
  placements: readonly BandPlacement[],
  features: readonly BandFeature[] = []
): Band {
  const w = Math.max(1, width);
  const h = Math.max(1, height);
  const scale = h / BAND_DEPTH_M;
  const pitch = PITCH * scale;
  const placed: Placed[] = placements.map(({ stone, along, across }) => ({
    ...stone,
    x: (clamp01(along) * w) / scale,
    z: ((across ?? 0.5) * h) / scale,
    group: 0,
  }));

  // Islands part the rows and take rings as a stone does.
  const islands: BandIsland[] = [];
  const grounds: Footprint[] = [...placed];
  const tools: BandTool[] = [];
  const marks: BandMark[] = [];
  /** Stretches raked in a pattern of their own, band pixels. */
  const zones: { kind: BandFeatureKind; left: number; right: number }[] = [];
  features.forEach((feature, n) => {
    const from = clamp01(Math.min(feature.from, feature.to)) * w;
    const to = clamp01(Math.max(feature.from, feature.to)) * w;
    if (to - from < pitch * 4) return;
    const mid = (from + to) / 2;
    if (PATTERNS.has(feature.kind)) {
      const inset = pitch * 1.5;
      zones.push({ kind: feature.kind, left: from + inset, right: to - inset });
    } else if (feature.kind === "moss") {
      const rx = Math.min(0.42, ((to - from) / scale) * 0.3);
      const rz = Math.min(0.26, BAND_DEPTH_M * 0.2);
      const cx = mid / scale;
      const cz = BAND_DEPTH_M * 0.5;
      grounds.push({ x: cx, z: cz, rx, rz, angle: 0 });
      const next = sequence(hashString(`moss:${n}`));
      const clumps: [number, number, number][] = [];
      for (let k = 0; k < 14; k++) {
        const a = next() * Math.PI * 2;
        const r = Math.sqrt(next()) * 0.78;
        clumps.push([
          r1((cx + Math.cos(a) * rx * r) * scale),
          r1((cz + Math.sin(a) * rz * r) * scale),
          r1((0.025 + next() * 0.035) * scale),
        ]);
      }
      islands.push({
        kind: "moss",
        outline: islandOutline(
          cx * scale,
          cz * scale,
          rx * scale,
          rz * scale,
          n
        ),
        clumps,
        x: r1(cx * scale),
        y: r1(cz * scale),
      });
    } else if (feature.kind === "pool") {
      const cx = mid / scale;
      const cz = BAND_DEPTH_M * 0.46;
      const r = 0.05;
      grounds.push({ x: cx, z: cz, rx: r, rz: r, angle: 0 });
      islands.push({
        kind: "pool",
        outline: islandOutline(
          cx * scale,
          cz * scale,
          r * 0.5 * scale,
          r * 0.42 * scale,
          n
        ),
        clumps: [],
        x: r1(cx * scale),
        y: r1(cz * scale),
      });
    } else if (feature.kind === "rake") {
      tools.push(rakeTool(from + (to - from) * 0.78, h * 0.5, scale));
    }
    if (feature.mark) {
      marks.push({
        x: r1(from + pitch * 1.5),
        y: r1(h - pitch * 1.6),
        text: feature.mark,
      });
    }
  });

  const inZone = (x: number) =>
    zones.some(
      (z) => x >= z.left - pitch * 0.75 && x <= z.right + pitch * 0.75
    );

  const rows: string[] = [];
  const length = w / scale;
  const step = 0.02;
  for (let k = 1; k * PITCH < BAND_DEPTH_M; k++) {
    const z = k * PITCH;
    const y = r1(z * scale);
    let d = "";
    let open: number | null = null;
    for (let x = 0; x <= length + step; x += step) {
      const end = x > length;
      const inside =
        !end && (fieldDistance(grounds, x, z) < BAND || inZone(x * scale));
      if (!inside && !end && open === null) open = x;
      if ((inside || end) && open !== null) {
        d += `M${r1(open * scale)} ${y}H${r1(Math.min(x, length) * scale)}`;
        open = null;
      }
    }
    if (d) rows.push(d);
  }
  for (const zone of zones)
    rows.push(...pattern(zone.kind, zone.left, zone.right, h, pitch));

  const rings: string[] = [];
  for (const s of grounds) {
    for (const level of ringCrests()) {
      const pts: [number, number][] = [];
      for (let k = 0; k < 120; k++) {
        const a = (k / 120) * Math.PI * 2;
        const ux = Math.cos(a);
        const uz = Math.sin(a);
        const t = rayToLevel(s, ux, uz, level);
        pts.push([(s.x + ux * t) * scale, (s.z + uz * t) * scale]);
      }
      rings.push(pathOf(pts));
    }
  }

  const stones = placed.map((s) => ({
    index: s.index,
    ...plan(s, scale),
    rise: r1(s.height * scale),
    x: r1(s.x * scale),
    y: r1(s.z * scale),
    r: r1(Math.max(s.rx, s.rz) * scale),
  }));

  return {
    width: w,
    height: h,
    scale,
    rows,
    rings,
    stones,
    islands,
    tools,
    marks,
  };
}
