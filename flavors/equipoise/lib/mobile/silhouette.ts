import { hashString, sequence } from "./hash";

/** The cut shapes a sheet can take; each slug picks one, with its own proportions. */
export type Family =
  "disc" | "leaf" | "teardrop" | "kidney" | "crescent" | "fin";

export const FAMILIES: readonly Family[] = [
  "disc",
  "leaf",
  "teardrop",
  "kidney",
  "crescent",
  "fin",
];

/** Points on every outline, so geometry has a fixed size per element. */
export const OUTLINE_POINTS = 48;

/**
 * A flat sheet's outline, scaled to unit area and hung from its balance
 * point: x and y in a flat array, y up, with the hanging hole at (0, 0) and
 * the centroid straight below it, so the sheet hangs plumb.
 */
export type Silhouette = {
  family: Family;
  /** x0, y0, x1, y1, ...: OUTLINE_POINTS points, counter-clockwise. */
  outline: readonly number[];
  /** Widest reach either side of the wire, at unit area. */
  reach: number;
  /** Depth below the hanging hole, at unit area. */
  depth: number;
  /** Height of the centroid below the hole, at unit area. */
  centroidDepth: number;
};

function polar(r: (t: number) => number): number[] {
  const out: number[] = [];
  for (let i = 0; i < OUTLINE_POINTS; i++) {
    const t = (i / OUTLINE_POINTS) * Math.PI * 2;
    const rr = r(t);
    out.push(Math.cos(t) * rr, Math.sin(t) * rr);
  }
  return out;
}

function crescent(thick: number): number[] {
  // Outer circle r 1 at the origin; the bite is a circle of r2 offset by d.
  const d = 0.42 + thick * 0.2;
  const r2 = 0.86;
  const c0 = (1 + d * d - r2 * r2) / (2 * d);
  const theta = Math.acos(Math.min(1, Math.max(-1, c0)));
  const psi = Math.acos(Math.min(1, Math.max(-1, (c0 - d) / r2)));
  const half = OUTLINE_POINTS / 2;
  const out: number[] = [];
  for (let i = 0; i < half; i++) {
    const t = theta + ((Math.PI * 2 - 2 * theta) * i) / (half - 1);
    out.push(Math.cos(t), Math.sin(t));
  }
  for (let i = 0; i < half; i++) {
    const t = Math.PI * 2 - psi - ((Math.PI * 2 - 2 * psi) * i) / (half - 1);
    out.push(d + Math.cos(t) * r2, Math.sin(t) * r2);
  }
  return out;
}

function rawOutline(family: Family, a: number, b: number): number[] {
  switch (family) {
    case "disc":
      return polar(() => 1);
    case "leaf":
      // Pointed at both ends: an ellipse pinched toward its tips.
      return polar((t) => 1 - 0.32 * Math.pow(Math.abs(Math.sin(t)), 0.6 + a));
    case "teardrop": {
      const out: number[] = [];
      for (let i = 0; i < OUTLINE_POINTS; i++) {
        const t = (i / OUTLINE_POINTS) * Math.PI * 2;
        out.push(
          Math.sin(t) * Math.pow(Math.sin(t / 2), 1.2 + a),
          Math.cos(t) * 1.15
        );
      }
      return out;
    }
    case "kidney":
      return polar(
        (t) =>
          1 +
          0.12 * Math.cos(2 * t) -
          (0.3 + 0.12 * b) *
            Math.exp(
              -Math.pow(
                Math.atan2(
                  Math.sin(t - Math.PI / 2),
                  Math.cos(t - Math.PI / 2)
                ) / 0.55,
                2
              )
            )
      );
    case "crescent":
      return crescent(b);
    case "fin": {
      // A rounded triangle (superformula, m = 3).
      const n = 3.2 + a * 2;
      return polar((t) => {
        const c = Math.abs(Math.cos((3 * t) / 4));
        const s = Math.abs(Math.sin((3 * t) / 4));
        return Math.pow(Math.pow(c, n) + Math.pow(s, n), -1 / n);
      });
    }
  }
}

/** Signed area and centroid of a closed polygon (shoelace). */
export function polygonMoments(points: readonly number[]) {
  let area = 0;
  let cx = 0;
  let cy = 0;
  const n = points.length / 2;
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    const x0 = points[i * 2] ?? 0;
    const y0 = points[i * 2 + 1] ?? 0;
    const x1 = points[j * 2] ?? 0;
    const y1 = points[j * 2 + 1] ?? 0;
    const cross = x0 * y1 - x1 * y0;
    area += cross;
    cx += (x0 + x1) * cross;
    cy += (y0 + y1) * cross;
  }
  area /= 2;
  if (Math.abs(area) < 1e-12) return { area: 0, cx: 0, cy: 0 };
  return { area, cx: cx / (6 * area), cy: cy / (6 * area) };
}

/** The highest point of the outline on the vertical line x = 0. */
function topAtAxis(points: readonly number[]): number {
  let top = Number.NEGATIVE_INFINITY;
  const n = points.length / 2;
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    const x0 = points[i * 2] ?? 0;
    const y0 = points[i * 2 + 1] ?? 0;
    const x1 = points[j * 2] ?? 0;
    const y1 = points[j * 2 + 1] ?? 0;
    if ((x0 <= 0 && x1 >= 0) || (x1 <= 0 && x0 >= 0)) {
      const y =
        x0 === x1 ? Math.max(y0, y1) : y0 + ((0 - x0) / (x1 - x0)) * (y1 - y0);
      if (y > top) top = y;
    }
  }
  return Number.isFinite(top) ? top : 0;
}

/**
 * The sheet a slug cuts: its family and proportions come from the slug's
 * hash, so the same project always hangs the same shape.
 */
export function silhouette(slug: string): Silhouette {
  const next = sequence(hashString(slug));
  const family = FAMILIES[Math.floor(next() * FAMILIES.length)] ?? "disc";
  const a = next();
  const b = next();
  const stretch = 0.72 + next() * 0.5;
  // Discs and leaves turn freely; the others keep their weight low, as cut.
  const turn =
    family === "disc" || family === "leaf"
      ? next() * Math.PI
      : (next() - 0.5) * 1.1 + (family === "crescent" ? Math.PI / 2 : 0);
  const raw = rawOutline(family, a, b);
  const cos = Math.cos(turn);
  const sin = Math.sin(turn);
  const turned: number[] = [];
  for (let i = 0; i < raw.length; i += 2) {
    const x = (raw[i] ?? 0) * stretch;
    const y = (raw[i + 1] ?? 0) / stretch;
    turned.push(x * cos - y * sin, x * sin + y * cos);
  }
  const { area, cx } = polygonMoments(turned);
  const scale = area !== 0 ? 1 / Math.sqrt(Math.abs(area)) : 1;
  const counter = area < 0;
  // Centroid onto the wire's axis, then the hole on the top edge above it.
  const centred: number[] = [];
  for (let i = 0; i < turned.length; i += 2) {
    centred.push(((turned[i] ?? 0) - cx) * scale, (turned[i + 1] ?? 0) * scale);
  }
  const hole = topAtAxis(centred);
  const outline: number[] = [];
  let reach = 0;
  let depth = 0;
  const n = centred.length / 2;
  for (let k = 0; k < n; k++) {
    const i = counter ? n - 1 - k : k;
    const x = centred[i * 2] ?? 0;
    const y = (centred[i * 2 + 1] ?? 0) - hole;
    outline.push(x, y);
    reach = Math.max(reach, Math.abs(x));
    depth = Math.max(depth, -y);
  }
  const { cy } = polygonMoments(outline);
  return { family, outline, reach, depth, centroidDepth: -cy };
}
