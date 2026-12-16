import {
  direction,
  findConstellation,
  MAG_LIMIT,
  SPHERE,
  starSize,
  type Constellation,
  type Sky,
  type Vec3,
} from "./sky";

/**
 * The atlas plate: the sky seen from its centre through a pinhole, which is
 * the gnomonic projection, exactly what the live camera draws. The SVG plate
 * and the canvas share these numbers, so the poster hands over to the live
 * sky without a shift. Pure; no DOM.
 */

/** The plate's reference frame, in SVG units. */
export const PLATE_W = 1200;
export const PLATE_H = 900;
export const PLATE_ASPECT = PLATE_W / PLATE_H;

/** Where the camera looks and how wide, per scene route. */
export type Aim = { ra: number; dec: number; fov: number };

export type SkyRoute = "home" | "projects" | "project" | "void";

/** Vertical field of view per route, degrees, at the plate's aspect. */
export const ROUTE_FOV: Record<SkyRoute, number> = {
  home: 46,
  projects: 54,
  project: 34,
  void: 40,
};

export const asSkyRoute = (route: string): SkyRoute =>
  route === "home" ||
  route === "projects" ||
  route === "project" ||
  route === "void"
    ? route
    : "home";

/** The slot's `data-scene-board`: the page's own figure, if any. */
export const encodeBoard = (slug: string | null) =>
  slug === null ? "" : `con:${slug}`;

export const decodeBoard = (board: string | null | undefined) =>
  board?.startsWith("con:") ? board.slice(4) : null;

/** A patch of sky no figure stands in, for the 404: below them all. */
export const VOID_AIM = { ra: 21.4, dec: -48 };

/** The aim for a board: a constellation's centre, else the void. */
export function aimFor(sky: Sky, slug: string | null, route: SkyRoute): Aim {
  const fov = ROUTE_FOV[route];
  const target = route === "void" ? null : findConstellation(sky, slug);
  if (target) return { ra: target.ra, dec: target.dec, fov };
  const first = sky.constellations[0];
  if (route !== "void" && first) return { ra: first.ra, dec: first.dec, fov };
  return { ...VOID_AIM, fov };
}

export type Basis = { f: Vec3; r: Vec3; u: Vec3 };

/** The camera's axes looking at (ra, dec), celestial north up. */
export function basisFor(ra: number, dec: number): Basis {
  const f = direction(ra, dec);
  // r = f x north(+y), u = r x f; never degenerate below |dec| = 90.
  let rx = -f.z;
  let rz = f.x;
  const len = Math.hypot(rx, rz) || 1;
  rx /= len;
  rz /= len;
  const r = { x: rx, y: 0, z: rz };
  const u = {
    x: r.y * f.z - r.z * f.y,
    y: r.z * f.x - r.x * f.z,
    z: r.x * f.y - r.y * f.x,
  };
  return { f, r, u };
}

/**
 * Half-extents (tangents) of the view for a box of `aspect`, covering it the
 * way SVG `slice` does: the plate's frame scales to fill, cropping the excess.
 */
export function viewTangents(fov: number, aspect: number) {
  const ty0 = Math.tan((fov * Math.PI) / 360);
  const tx0 = ty0 * PLATE_ASPECT;
  return aspect >= PLATE_ASPECT
    ? { tx: tx0, ty: tx0 / aspect }
    : { tx: ty0 * aspect, ty: ty0 };
}

/** A direction on the plate, in SVG units; null behind the observer. */
export function toPlate(
  b: Basis,
  v: Vec3,
  fov: number
): { x: number; y: number } | null {
  const p = v.x * b.f.x + v.y * b.f.y + v.z * b.f.z;
  if (p <= 0.05) return null;
  const sx = (v.x * b.r.x + v.y * b.r.y + v.z * b.r.z) / p;
  const sy = (v.x * b.u.x + v.y * b.u.y + v.z * b.u.z) / p;
  const { tx, ty } = viewTangents(fov, PLATE_ASPECT);
  return {
    x: PLATE_W / 2 + (sx / tx) * (PLATE_W / 2),
    y: PLATE_H / 2 - (sy / ty) * (PLATE_H / 2),
  };
}

export type PlateStar = {
  x: number;
  y: number;
  r: number;
  /** Catalogue index, or -1 for a field star. */
  con: number;
};

export type PlateLine = {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  con: number;
};

export type PlateLabel = {
  slug: string;
  name: string;
  abbr: string;
  x: number;
  y: number;
  con: number;
};

export type PlateLayout = {
  field: PlateStar[];
  stars: PlateStar[];
  lines: PlateLine[];
  labels: PlateLabel[];
  /** Graticule polylines as SVG path data: hour circles and parallels. */
  grid: string;
  /** The celestial equator, drawn a little stronger. */
  equator: string;
  /** The ecliptic, dashed. */
  ecliptic: string;
};

const MARGIN = 60;
const inside = (p: { x: number; y: number }, m = MARGIN) =>
  p.x > -m && p.x < PLATE_W + m && p.y > -m && p.y < PLATE_H + m;

/** A figure star's radius in plate units (CSS px at the plate's own size). */
export const starRadius = (mag: number) => starSize(mag) / 2;

/**
 * A field star's radius: smaller than a figure star of the same magnitude,
 * so the figures read first, and nearer stars a touch larger, as the live
 * sky draws them.
 */
export const fieldRadius = (s: { mag: number; depth: number }) =>
  starRadius(s.mag) * 0.5 * Math.sqrt(SPHERE / s.depth);

/** Polylines through `points`, broken wherever a point falls out of view. */
function polyline(
  b: Basis,
  fov: number,
  points: readonly Vec3[],
  closed: boolean
): string {
  let d = "";
  let pen = false;
  const all = closed ? [...points, points[0]] : points;
  for (const v of all) {
    if (!v) continue;
    const p = toPlate(b, v, fov);
    if (!p || !inside(p, 400)) {
      pen = false;
      continue;
    }
    d += `${pen ? "L" : "M"}${p.x.toFixed(1)} ${p.y.toFixed(1)}`;
    pen = true;
  }
  return d;
}

/** The graticule as unit vectors: hour circles every hour, parallels every 10 degrees. */
export function graticule(): {
  lines: Vec3[][];
  equator: Vec3[];
  ecliptic: Vec3[];
} {
  const lines: Vec3[][] = [];
  for (let h = 0; h < 24; h++) {
    const line: Vec3[] = [];
    for (let dec = -80; dec <= 80; dec += 4) line.push(direction(h, dec));
    lines.push(line);
  }
  for (let dec = -80; dec <= 80; dec += 10) {
    if (dec === 0) continue;
    const line: Vec3[] = [];
    for (let m = 0; m <= 24 * 12; m++) line.push(direction(m / 12, dec));
    lines.push(line);
  }
  const equator: Vec3[] = [];
  for (let m = 0; m <= 24 * 12; m++) equator.push(direction(m / 12, 0));
  // The ecliptic: the equator tilted 23.44 degrees about the RA 0 axis.
  const e = (23.44 * Math.PI) / 180;
  const ecliptic = equator.map((v) => ({
    x: v.x,
    y: v.y * Math.cos(e) - v.z * Math.sin(e),
    z: v.y * Math.sin(e) + v.z * Math.cos(e),
  }));
  return { lines, equator, ecliptic };
}

let cachedGrid: ReturnType<typeof graticule> | null = null;

/** Every field star a tier draws, brighter than the limit, in front of the plate. */
export function layoutPlate(
  sky: Sky,
  aim: Aim,
  options: { fieldLimit?: number; magLimit?: number } = {}
): PlateLayout {
  const { fieldLimit = sky.field.length, magLimit = MAG_LIMIT } = options;
  const b = basisFor(aim.ra, aim.dec);
  const field: PlateStar[] = [];
  for (let i = 0; i < Math.min(fieldLimit, sky.field.length); i++) {
    const s = sky.field[i];
    if (!s || s.mag > magLimit) continue;
    const p = toPlate(b, s, aim.fov);
    if (!p || !inside(p, 10)) continue;
    field.push({
      x: p.x,
      y: p.y,
      r: fieldRadius(s),
      con: -1,
    });
  }
  const stars: PlateStar[] = [];
  const lines: PlateLine[] = [];
  const labels: PlateLabel[] = [];
  for (const c of sky.constellations) {
    const placed = c.stars.map((s) => toPlate(b, s, aim.fov));
    for (const [a, z] of c.edges) {
      const p = placed[a];
      const q = placed[z];
      if (!p || !q || (!inside(p) && !inside(q))) continue;
      lines.push({ x1: p.x, y1: p.y, x2: q.x, y2: q.y, con: c.index });
    }
    let low = -Infinity;
    let any = false;
    c.stars.forEach((s, i) => {
      const p = placed[i];
      if (!p || !inside(p, 10)) return;
      any = true;
      low = Math.max(low, p.y);
      stars.push({ x: p.x, y: p.y, r: starRadius(s.mag), con: c.index });
    });
    const centre = toPlate(b, c.centre, aim.fov);
    if (any && centre) {
      labels.push({
        slug: c.slug,
        name: c.name,
        abbr: c.abbr,
        x: centre.x,
        y: Math.max(centre.y, low) + 34,
        con: c.index,
      });
    }
  }
  cachedGrid ??= graticule();
  return {
    field,
    stars,
    lines,
    labels,
    grid: cachedGrid.lines.map((l) => polyline(b, aim.fov, l, false)).join(""),
    equator: polyline(b, aim.fov, cachedGrid.equator, false),
    ecliptic: polyline(b, aim.fov, cachedGrid.ecliptic, false),
  };
}

/** A figure on its own, fitted to a square of `size`: cards and the picker. */
export function figureGlyph(c: Constellation, size: number, pad = 0.16) {
  const b = basisFor(c.ra, c.dec);
  const raw = c.stars.map((s) => {
    const p = s.x * b.f.x + s.y * b.f.y + s.z * b.f.z || 1;
    return {
      x: (s.x * b.r.x + s.y * b.r.y + s.z * b.r.z) / p,
      y: -(s.x * b.u.x + s.y * b.u.y + s.z * b.u.z) / p,
      mag: s.mag,
    };
  });
  let extent = 0.02;
  for (const p of raw) extent = Math.max(extent, Math.abs(p.x), Math.abs(p.y));
  const k = (size * (0.5 - pad)) / extent;
  const stars = raw.map((p) => ({
    x: size / 2 + p.x * k,
    y: size / 2 + p.y * k,
    r: starRadius(p.mag) * (size / 260),
  }));
  const lines = c.edges.flatMap(([a, z]) => {
    const p = stars[a];
    const q = stars[z];
    return p && q ? [{ x1: p.x, y1: p.y, x2: q.x, y2: q.y }] : [];
  });
  return { stars, lines };
}
