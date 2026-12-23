import {
  direction,
  findConstellation,
  formatMag,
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
  // r = f x north(+y), u = r x f. At a pole f x north vanishes, so the
  // hour circle of `ra` stands in for north and the plate keeps its turn.
  const a = ra * 15 * (Math.PI / 180);
  const len = Math.hypot(f.z, f.x);
  const rx = len > 1e-9 ? -f.z / len : Math.cos(a);
  const rz = len > 1e-9 ? f.x / len : -Math.sin(a);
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
  /** The name's centre and baseline, in plate units. */
  x: number;
  y: number;
  con: number;
};

/** A rectangle: left, top, right, bottom. */
export type Box = { x0: number; y0: number; x1: number; y1: number };

/** A figure to name: its visible stars' extent and its centre's x. */
export type LabelSeed = {
  con: number;
  /** Where the name centres across, before it is kept inside the view. */
  cx: number;
  left: number;
  right: number;
  top: number;
  bottom: number;
  /** The name's set width and height (cap height plus descent). */
  w: number;
  h: number;
};

export type LabelSpot = { con: number; x: number; y: number };

/** Where a name's box sits, for a baseline at (x, y): the span is lifted 82%. */
export const boxAt = (x: number, y: number, w: number, h: number): Box => ({
  x0: x - w / 2,
  y0: y - h * 0.82,
  x1: x + w / 2,
  y1: y + h * 0.18,
});

const grow = (b: Box, by: number): Box => ({
  x0: b.x0 - by,
  y0: b.y0 - by,
  x1: b.x1 + by,
  y1: b.y1 + by,
});

const overlaps = (a: Box, b: Box) =>
  a.x0 < b.x1 && b.x0 < a.x1 && a.y0 < b.y1 && b.y0 < a.y1;

/** Whether segment p-q crosses box `b` (Liang-Barsky). */
function crosses(
  b: Box,
  l: { x1: number; y1: number; x2: number; y2: number }
) {
  const dx = l.x2 - l.x1;
  const dy = l.y2 - l.y1;
  let t0 = 0;
  let t1 = 1;
  const sides: [number, number][] = [
    [-dx, l.x1 - b.x0],
    [dx, b.x1 - l.x1],
    [-dy, l.y1 - b.y0],
    [dy, b.y1 - l.y1],
  ];
  for (const [p, q] of sides) {
    if (p === 0) {
      if (q < 0) return false;
      continue;
    }
    const t = q / p;
    if (p < 0) t0 = Math.max(t0, t);
    else t1 = Math.min(t1, t);
    if (t0 > t1) return false;
  }
  return true;
}

/**
 * Sets the figure names the way an atlas does: under the figure, else over
 * it, else beside it; always wholly inside the view, clear of the corner
 * prints and of every other name, and off the figure lines where it can be.
 * The chosen figure is named first and always; a name with no clear place
 * is left off rather than printed over another. Pure, in any units.
 */
export function placeLabels(
  seeds: readonly LabelSeed[],
  options: {
    view: Box;
    /** Space between a figure's stars and its name. */
    gap: number;
    /** Corner prints and anything else a name must keep off. */
    reserved?: readonly Box[];
    lines?: readonly { x1: number; y1: number; x2: number; y2: number }[];
    selected: number;
    /** How far every name keeps in from the view's edge. */
    pad?: number;
    /** A further test of a name's box, for a view that is not a rectangle. */
    inside?: (box: Box) => boolean;
    /** Clear space kept between two names, so they never touch. */
    space?: number;
  }
): LabelSpot[] {
  const { view, gap, reserved = [], lines = [], selected } = options;
  const pad = options.pad ?? gap * 0.5;
  const order = [...seeds].sort(
    (a, b) => Number(b.con === selected) - Number(a.con === selected)
  );
  const taken: Box[] = [...reserved];
  /** The names already set, kept `space` apart from the next. */
  const named: Box[] = [];
  const space = options.space ?? 0;
  const spots: LabelSpot[] = [];
  const keepIn = (x: number, w: number) =>
    Math.min(
      Math.max(x, view.x0 + pad + w / 2),
      Math.max(view.x0 + pad + w / 2, view.x1 - pad - w / 2)
    );
  for (const s of order) {
    const below = s.bottom + gap + s.h * 0.82;
    const above = s.top - gap - s.h * 0.18;
    const mid = (s.top + s.bottom) / 2 + s.h * 0.32;
    const candidates: [number, number][] = [
      [keepIn(s.cx, s.w), below],
      [keepIn(s.cx, s.w), above],
      [s.right + gap + s.w / 2, mid],
      [s.left - gap - s.w / 2, mid],
    ];
    const fits = (x: number, y: number, strict: boolean) => {
      const b = boxAt(x, y, s.w, s.h);
      if (
        b.x0 < view.x0 + pad - 0.5 ||
        b.x1 > view.x1 - pad + 0.5 ||
        b.y0 < view.y0 + pad ||
        b.y1 > view.y1 - pad
      ) {
        return false;
      }
      if (options.inside && !options.inside(b)) return false;
      if (taken.some((t) => overlaps(t, b))) return false;
      if (named.some((t) => overlaps(t, grow(b, space)))) return false;
      return !strict || !lines.some((l) => crosses(b, l));
    };
    const spot =
      candidates.find(([x, y]) => fits(x, y, true)) ??
      candidates.find(([x, y]) => fits(x, y, false)) ??
      (s.con === selected && !options.inside
        ? [keepIn(s.cx, s.w), Math.min(below, view.y1 - pad - s.h * 0.18)]
        : null);
    if (!spot) continue;
    const [x, y] = spot;
    taken.push(boxAt(x, y, s.w, s.h));
    named.push(boxAt(x, y, s.w, s.h));
    spots.push({ con: s.con, x, y });
  }
  return spots;
}

/** The plate units a name takes at `size`: italic capitals tracked 0.16em. */
export const labelWidth = (name: string, size: number) =>
  [...name].length * size * 0.8;

/**
 * The room a plate's names keep, in plate units for names set at `size`:
 * the gap to their figure, the margin in from the frame, and the clear
 * space between two names. The poster and the live sky share it, so a
 * name stands in the same place on both.
 */
export const plateLabelRoom = (size: number) => ({
  gap: size * 0.6,
  pad: size * 0.75,
  space: size * 0.45,
});

/** Stars as points a name keeps off where it can, as it keeps off lines. */
export const starPoints = (stars: readonly { x: number; y: number }[]) =>
  stars.map((p) => ({ x1: p.x, y1: p.y, x2: p.x, y2: p.y }));

/**
 * The views the poster is cut to: the whole 4:3 plate from `sm` up, and its
 * middle square below (the slot's aspect), each with its own name size so
 * the names read at about the size the live sky sets them.
 */
export const PLATE_VIEWS = {
  wide: {
    view: { x0: 0, y0: 0, x1: PLATE_W, y1: PLATE_H },
    size: 23,
    /** Plate units per CSS px at the smallest wide plate. */
    unitsPerPx: 2,
  },
  square: {
    view: {
      x0: (PLATE_W - PLATE_H) / 2,
      y0: 0,
      x1: (PLATE_W + PLATE_H) / 2,
      y1: PLATE_H,
    },
    size: 32,
    unitsPerPx: 2.5,
  },
} satisfies Record<string, { view: Box; size: number; unitsPerPx: number }>;

/**
 * The corner prints' boxes for a view, from their text: 11px mono at 0.6em a
 * glyph, 12px in from the frame, 10px down, with a 4px pad each side.
 */
export function cornerBoxes(
  corners: { tl: string; tr: string; bl: string; br: string },
  view: Box,
  unitsPerPx: number,
  bottomLeft: boolean
): Box[] {
  const k = unitsPerPx;
  const w = (text: string) => (text.length * 6.6 + 8 + 16) * k;
  const h = 34 * k;
  const boxes: Box[] = [
    { x0: view.x0, y0: view.y0, x1: view.x0 + w(corners.tl), y1: view.y0 + h },
    { x0: view.x1 - w(corners.tr), y0: view.y0, x1: view.x1, y1: view.y0 + h },
    { x0: view.x1 - w(corners.br), y0: view.y1 - h, x1: view.x1, y1: view.y1 },
  ];
  if (bottomLeft) {
    boxes.push({
      x0: view.x0,
      y0: view.y1 - h,
      x1: view.x0 + w(corners.bl),
      y1: view.y1,
    });
  }
  return boxes;
}

/** What a plate prints in its four corners. */
export const cornerTexts = (plate: string, epoch: string, fov: number) => ({
  tl: `Plate ${plate}`,
  tr: `Epoch ${epoch}`,
  bl: `Gnomonic, field ${Math.round(fov)}\u00b0`,
  br: `Lim. mag. ${MAG_LIMIT}`,
});

export type PlateLayout = {
  field: PlateStar[];
  stars: PlateStar[];
  lines: PlateLine[];
  /** Names set for the whole 4:3 plate. */
  labels: PlateLabel[];
  /** Names set for the plate's middle square, as phones cut it. */
  squareLabels: PlateLabel[];
  /** Graticule polylines as SVG path data: hour circles and parallels. */
  grid: string;
  /** The celestial equator, drawn a little stronger. */
  equator: string;
  /** The ecliptic, dashed. */
  ecliptic: string;
  /** Every figure's boundary, an atlas's box of hour circles and parallels. */
  bounds: string;
  /** The centred figure's stars, each with its magnitude, as atlases print them. */
  mags: { x: number; y: number; text: string; r: number }[];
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
  return { lines, equator, ecliptic: ecliptic(24 * 12) };
}

/** The ecliptic in `steps` points: the equator tilted 23.44 degrees about the RA 0 axis. */
export function ecliptic(steps: number): Vec3[] {
  const e = (23.44 * Math.PI) / 180;
  const out: Vec3[] = [];
  for (let m = 0; m <= steps; m++) {
    const v = direction((m / steps) * 24, 0);
    out.push({
      x: v.x,
      y: v.y * Math.cos(e) - v.z * Math.sin(e),
      z: v.y * Math.sin(e) + v.z * Math.cos(e),
    });
  }
  return out;
}

/**
 * A figure's boundary as unit-vector polylines: the box of hour circles and
 * parallels round its stars, with `margin` degrees to spare, the way the
 * modern constellation boundaries run along right ascension and declination.
 */
export function figureBounds(c: Constellation, margin = 1.8): Vec3[][] {
  let lo = 0;
  let hi = 0;
  let south = 90;
  let north = -90;
  for (const s of c.stars) {
    const d = ((((s.ra - c.ra) % 24) + 36) % 24) - 12;
    lo = Math.min(lo, d);
    hi = Math.max(hi, d);
    south = Math.min(south, s.dec);
    north = Math.max(north, s.dec);
  }
  south = Math.max(-88, south - margin);
  north = Math.min(88, north + margin);
  const widest = Math.cos(
    (Math.max(Math.abs(south), Math.abs(north)) * Math.PI) / 180
  );
  const pad = margin / 15 / Math.max(0.2, widest);
  const from = c.ra + lo - pad;
  const to = c.ra + hi + pad;
  const parallel = (dec: number) =>
    Array.from({ length: 13 }, (_, i) =>
      direction(from + ((to - from) * i) / 12, dec)
    );
  const meridian = (ra: number) =>
    Array.from({ length: 9 }, (_, i) =>
      direction(ra, south + ((north - south) * i) / 8)
    );
  return [parallel(south), parallel(north), meridian(from), meridian(to)];
}

let cachedGrid: ReturnType<typeof graticule> | null = null;

/** Every field star a tier draws, brighter than the limit, in front of the plate. */
export function layoutPlate(
  sky: Sky,
  aim: Aim,
  options: {
    fieldLimit?: number;
    magLimit?: number;
    /** The corner prints, so no name is set under them. */
    corners?: { tl: string; tr: string; bl: string; br: string };
    /** The centred figure's index: named first, and always. */
    selected?: number;
  } = {}
): PlateLayout {
  const { fieldLimit = sky.field.length, magLimit = MAG_LIMIT } = options;
  const corners = options.corners ?? cornerTexts("", "", aim.fov);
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
  const placed: {
    c: Constellation;
    at: ({ x: number; y: number } | null)[];
  }[] = [];
  for (const c of sky.constellations) {
    const at = c.stars.map((s) => toPlate(b, s, aim.fov));
    placed.push({ c, at });
    for (const [a, z] of c.edges) {
      const p = at[a];
      const q = at[z];
      if (!p || !q || (!inside(p) && !inside(q))) continue;
      lines.push({ x1: p.x, y1: p.y, x2: q.x, y2: q.y, con: c.index });
    }
    c.stars.forEach((s, i) => {
      const p = at[i];
      if (!p || !inside(p, 10)) return;
      stars.push({ x: p.x, y: p.y, r: starRadius(s.mag), con: c.index });
    });
  }
  const selected = options.selected ?? -1;
  const nameFor = (key: keyof typeof PLATE_VIEWS): PlateLabel[] => {
    const { view, size, unitsPerPx } = PLATE_VIEWS[key];
    const seeds = placed.flatMap(({ c, at }) => {
      const seen = at.filter(
        (p): p is { x: number; y: number } =>
          p !== null &&
          p.x > view.x0 &&
          p.x < view.x1 &&
          p.y > view.y0 &&
          p.y < view.y1
      );
      if (!seen.length) return [];
      const centre = toPlate(b, c.centre, aim.fov);
      const xs = seen.map((p) => p.x);
      const ys = seen.map((p) => p.y);
      return [
        {
          con: c.index,
          cx: centre ? centre.x : (Math.min(...xs) + Math.max(...xs)) / 2,
          left: Math.min(...xs),
          right: Math.max(...xs),
          top: Math.min(...ys),
          bottom: Math.max(...ys),
          w: labelWidth(c.name, size),
          h: size * 1.05,
        },
      ];
    });
    const spots = placeLabels(seeds, {
      ...plateLabelRoom(size),
      view,
      reserved: cornerBoxes(corners, view, unitsPerPx, key === "wide"),
      lines: [...lines, ...starPoints(stars)],
      selected,
    });
    return spots.flatMap((spot) => {
      const c = sky.constellations[spot.con];
      return c
        ? [
            {
              slug: c.slug,
              name: c.name,
              abbr: c.abbr,
              x: spot.x,
              y: spot.y,
              con: c.index,
            },
          ]
        : [];
    });
  };
  cachedGrid ??= graticule();
  const chosen = sky.constellations[selected];
  const mags = chosen
    ? chosen.stars.flatMap((s) => {
        const p = toPlate(b, s, aim.fov);
        if (!p || !inside(p, 0)) return [];
        return [
          { x: p.x, y: p.y, r: starRadius(s.mag), text: formatMag(s.mag) },
        ];
      })
    : [];
  return {
    bounds: sky.constellations
      .flatMap((c) =>
        figureBounds(c).map((l) => polyline(b, aim.fov, l, false))
      )
      .join(""),
    mags,
    field,
    stars,
    lines,
    labels: nameFor("wide"),
    squareLabels: nameFor("square"),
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
