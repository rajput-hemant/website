import { decodeVessel, edgeAt, vesselParams, type VesselParams } from "./form";
import { clays, glazes, type GlazeId } from "./glaze";
import { radiusAt, throwSection, type Section } from "./profile";
import { between, generator } from "./random";

/** The camera's elevation above the shelf; the scene looks down by the same angle. */
export const ELEVATION = (8 * Math.PI) / 180;
/** Width over height of every stage, poster and canvas alike. */
export const STAGE_ASPECT = 0.8;
/** Where the shelf's front edge sits, as a fraction of the stage from the top. */
export const SHELF_LINE = 0.8;

const COS = Math.cos(ELEVATION);
const SIN = Math.sin(ELEVATION);
const f = (n: number) => Math.round(n * 100) / 100;

/** How much of the stage, in mm, a pot is shown in: tall enough with air round it. */
export function stageSpan(section: Section): number {
  const byHeight = section.height * 1.55;
  const byWidth = (section.radius * 2 * 1.3) / STAGE_ASPECT;
  return Math.min(460, Math.max(210, byHeight, byWidth));
}

/** sRGB hex blend, for the plate's gradients. */
export function mixHex(a: string, b: string, t: number): string {
  const read = (hex: string) => {
    const n = Number.parseInt(hex.slice(1), 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  };
  const [ar = 0, ag = 0, ab = 0] = read(a);
  const [br = 0, bg = 0, bb = 0] = read(b);
  const w = Math.min(1, Math.max(0, t));
  const c = (x: number, y: number) =>
    Math.round(x + (y - x) * w)
      .toString(16)
      .padStart(2, "0");
  return `#${c(ar, br)}${c(ag, bg)}${c(ab, bb)}`;
}

/** The glaze's colour at thickness `t`: thin over edges, base, pooled. */
export function glazeTone(params: VesselParams, t: number): string {
  const g = glazes[params.glaze];
  return t < 0.5
    ? mixHex(g.thin, g.base, t / 0.5)
    : mixHex(g.base, g.pool, (t - 0.5) / 0.5);
}

/** sRGB hex to linear channels, and back. */
const toLinear = (hex: string) => {
  const n = Number.parseInt(hex.slice(1), 16);
  return [16, 8, 0].map((shift) => {
    const c = ((n >> shift) & 255) / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
};
const encode = (c: number) => {
  const v = Math.min(1, Math.max(0, c));
  return v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055;
};
/** Relative luminance of an sRGB hex, 0 to 1. */
const lum = (hex: string) => {
  const [r = 0, g = 0, b = 0] = toLinear(hex);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const toHex = (rgb: readonly number[]) =>
  `#${rgb
    .map((c) =>
      Math.round(encode(c) * 255)
        .toString(16)
        .padStart(2, "0")
    )
    .join("")}`;

/*
 * The studio's light as the live shader has it (`vessel-material.ts`, the
 * light theme's tokens): a window key up and to the left, wrapped, and a
 * hemisphere from the warm floor to the sky. The plate is lit by the same
 * sums, so the poster and the live pot are one material.
 */
const KEY = toLinear("#fff4e6");
const SKY = toLinear("#f2efe9");
const FLOOR = toLinear("#cdb79a");
const KEY_DIR = [-0.62, 0.62, 0.48];
/** The side the key falls on most squarely: the plate's colours are lit for it. */
const BRIGHT = Math.atan2(KEY_DIR[0] ?? 0, KEY_DIR[2] ?? 1);

/** The light falling on a wall with section normal (nr, ny), `phi` round from the front. */
function shade(nr: number, ny: number, phi: number) {
  const dot =
    (KEY_DIR[0] ?? 0) * nr * Math.sin(phi) +
    (KEY_DIR[1] ?? 0) * ny +
    (KEY_DIR[2] ?? 0) * nr * Math.cos(phi);
  const wrap = Math.max(0, (dot + 0.4) / 1.4);
  const up = ny * 0.5 + 0.5;
  return KEY.map(
    (k, i) =>
      k * wrap * 0.85 +
      ((FLOOR[i] ?? 0) + ((SKY[i] ?? 0) - (FLOOR[i] ?? 0)) * up) * 0.5
  );
}

/**
 * A colour as the window lights it on the bright side, foot shade included;
 * `occlusion` dims it as the shader's own shade does (the inside).
 */
function lit(hex: string, nr: number, ny: number, y: number, occlusion = 1) {
  const light = shade(nr, ny, BRIGHT);
  const k = (0.7 + 0.3 * Math.min(1, Math.max(0, y / 10)) ** 2) * occlusion;
  return toHex(toLinear(hex).map((c, i) => c * (light[i] ?? 0) * k));
}

/**
 * The fall of light across the pot, as a multiply over the lit colours:
 * the window side at full strength, round to the shaded side.
 */
const ACROSS = Array.from({ length: 11 }, (_, i) => {
  const phi = Math.asin(i / 5 - 1);
  const top = shade(1, 0, BRIGHT);
  return {
    offset: i / 10,
    color: toHex(shade(1, 0, phi).map((c, j) => c / (top[j] ?? 1))),
  };
});

/**
 * The window seen in the glaze, across the pot: where a wall facing the
 * camera reflects it (`window` in the shader, at the wall's mean slope).
 */
const WINDOW = Array.from({ length: 21 }, (_, i) => {
  const phi = Math.asin(i / 10 - 1);
  const x = Math.abs(COS * Math.sin(2 * phi) + 0.5);
  // The shader's edge wavers with the glaze, which on average widens it.
  const t = Math.min(1, Math.max(0, (0.5 - x) / 0.42));
  return { offset: i / 20, value: f(t * t * (3 - 2 * t)) };
});
/** Where round the pot the window sits (the shader's r.x = -0.5). */
const WINDOW_AT = -0.5 * Math.asin(0.5 / COS);

/**
 * How strongly the window shows at a height, as white over the glaze there:
 * only where the wall tilts up to it, more on a dark glaze than a light one
 * (the shader adds light; on paper that is a white veil).
 */
function windowAt(base: string, nr: number, ny: number, gloss: number) {
  const nv = ny * SIN + nr * Math.cos(WINDOW_AT) * COS;
  const ry = 2 * nv * ny - SIN;
  const t = Math.min(1, Math.max(0, (ry + 0.2) / 0.65));
  const fresnel = 0.04 + 0.96 * (1 - Math.max(0, nv)) ** 5;
  // Brighter than the bare sum: the shader's speculars and waver add to it.
  // The live pot's window reads about twice as bright as this sum on a
  // real screen (its tone mapping lifts the highlight), so the plate's does.
  const add = t * t * (3 - 2 * t) * gloss * (0.1 + 0.3 * fresnel) * 2;
  const before = toLinear(base);
  let alpha = 0;
  before.forEach((c, i) => {
    const was = encode(c);
    const now = encode(c + add * (KEY[i] ?? 1));
    alpha = Math.max(alpha, was < 1 ? (now - was) / (1 - was) : 0);
  });
  return f(alpha);
}

export type Plate = {
  params: VesselParams;
  section: Section;
  viewBox: string;
  /** Stage height in mm. */
  span: number;
  body: string;
  glazed: string;
  /**
   * The top of the pot: the lip seen from just above (`lip`, out to the
   * crown, in the rim's own lit colour) and the opening inside it (`rx`,
   * `ry`), where the far wall shows (`inside`).
   */
  mouth: {
    rx: number;
    ry: number;
    cy: number;
    /** The opening's centre, set back from the lip's (`cy`). */
    openCy: number;
    lip: { rx: number; ry: number };
  };
  shadow: { rx: number; ry: number };
  /** The glaze's colour by height, foot (0) to lip (1), lit on the window side. */
  bands: readonly { offset: number; color: string }[];
  /** How strongly the window shows in the glaze by height, 0 to 1. */
  shine: readonly { offset: number; value: number }[];
  /** The light across the pot, as multiply colours, window side (0) to shade (1). */
  across: readonly { offset: number; color: string }[];
  /** The window's reflection across the pot, 0 to 1. */
  window: readonly { offset: number; value: number }[];
  /** y of the lip in plate units (negative is up). */
  top: number;
  width: number;
  speckles: readonly { x: number; y: number; r: number }[];
  crackle: string;
  crawl: readonly { x: number; y: number; rx: number; ry: number }[];
  rings: string;
  /** The far inside wall seen through the mouth, lip (0) to depth (1). */
  inside: readonly { offset: number; color: string }[];
  /** The whole inside wall behind the wire's cut, lip (0) to floor (1). */
  hollow: readonly { offset: number; color: string }[];
  colors: {
    clay: string;
    /** The bare clay as the window lights it. */
    fired: string;
    /** Where the dip ran thick, lit: the glaze's mottling, and how strong. */
    mottle: string;
    mottleOpacity: number;
    iron: string;
    lip: string;
    /** The lip's top, lit as the crown of the wall is. */
    rim: string;
    pool: string;
    gloss: number;
  };
};

/** A point on the pot, seen from the camera, in plate units (mm, y down). */
function project(r: number, phi: number, y: number) {
  return { x: r * Math.sin(phi), y: -(y * COS - r * Math.cos(phi) * SIN) };
}

/**
 * The pot as a flat catalogue plate: silhouette, glazed area, mouth, shade,
 * speckle, crackle and crawl, all from the same params and section the
 * scene throws, framed on the same stage. Pure data; `VesselPlate` draws it.
 */
export function drawPlate(params: VesselParams, detail = 48): Plate {
  const section = throwSection(params, detail);
  const { points, inside } = section;
  const span = stageSpan(section);
  const width = span * STAGE_ASPECT;
  const viewBox = [-width / 2, -span * SHELF_LINE, width, span]
    .map(f)
    .join(" ");

  const outside = points.slice(3, inside);
  const top = Math.max(...outside.map((p) => p.y));
  // The silhouette climbs the wall to the crown of the lip and no further:
  // past it the lip turns in, and seen from above the turn is the top of
  // the lip, not its outline (going on drew a notch at each side).
  const crownAt = outside.findIndex((p) => p.y >= top);
  const wall = outside.slice(0, crownAt + 1);
  const crown = wall[wall.length - 1] ?? { r: section.rim, y: top };
  const rim = crown.r;
  const foot = section.foot;
  const right = wall.map((p) => `${f(p.r)} ${f(-p.y * COS)}`);
  const left = [...wall].reverse().map((p) => `${f(-p.r)} ${f(-p.y * COS)}`);
  const rimY = -top * COS;
  const body = [
    `M ${right.join(" L ")}`,
    `A ${f(rim)} ${f(rim * SIN)} 0 0 0 ${f(-rim)} ${f(rimY)}`,
    `L ${left.join(" L ")}`,
    `A ${f(foot)} ${f(foot * SIN)} 0 0 0 ${f(foot)} 0 Z`,
  ].join(" ");

  // The dipped edge across the front, left to right.
  const edge: string[] = [];
  for (let k = 0; k <= 40; k++) {
    const phi = -Math.PI / 2 + (Math.PI * k) / 40;
    const y = Math.min(top, Math.max(0, edgeAt(params, phi)));
    const r = radiusAt(section, y) || foot;
    const p = project(r, phi, y);
    edge.push(`${f(p.x)} ${f(p.y)}`);
  }
  const far = section.radius * 2;
  const first = edge[0] ?? "0 0";
  const last = edge[edge.length - 1] ?? "0 0";
  const level = (point: string) => point.split(" ")[1] ?? "0";
  const glazed = [
    `M ${f(-far)} ${level(first)} L ${edge.join(" L ")}`,
    `L ${f(far)} ${level(last)} L ${f(far)} ${f(-top * 2)} L ${f(-far)} ${f(-top * 2)} Z`,
  ].join(" ");

  const step = Math.max(1, Math.floor(outside.length / 18));
  const bands: { offset: number; color: string }[] = [];
  const shine: { offset: number; value: number }[] = [];
  const gloss = glazes[params.glaze].gloss;
  // Up the wall to the crown, every point of the last 10 mm: the glaze
  // breaks thin over the lip (tenmoku's rust rim), a band the coarse step
  // skipped, so the plate's rim read as the body's colour.
  for (let i = 0; i < wall.length; i++) {
    const p = wall[i];
    if (!p) continue;
    if (i % step !== 0 && i !== wall.length - 1 && top - p.y > 10) continue;
    const offset = f(Math.min(1, Math.max(0, p.y / top)));
    const color = lit(glazeTone(params, p.thick), p.nr, p.ny, p.y);
    bands.push({ offset, color });
    shine.push({ offset, value: windowAt(color, p.nr, p.ny, gloss) });
  }

  const random = generator(params.seed ^ 0x9e3779b9);
  const clay = clays[params.clay];
  const glaze = glazes[params.glaze];

  const speckles: { x: number; y: number; r: number }[] = [];
  // Fine and many, as the shader's iron dots are.
  const count = Math.round(params.speckle * 190 * (top / 200));
  for (let k = 0; k < count; k++) {
    const y = between(random, 2, top - 2);
    const r = radiusAt(section, y);
    const x = between(random, -0.94, 0.94) * r;
    speckles.push({
      x: f(x),
      y: f(-y * COS),
      r: f(between(random, 0.3, 0.75)),
    });
  }

  let crackle = "";
  if (params.crackle > 0) {
    const cell = params.crackle * 1.6;
    const rows = Math.ceil(top / cell) + 1;
    const cols = Math.ceil((section.radius * 2) / cell) + 1;
    const grid: { x: number; y: number }[][] = [];
    for (let j = 0; j < rows; j++) {
      const row: { x: number; y: number }[] = [];
      for (let i = 0; i < cols; i++) {
        row.push({
          x: -section.radius + (i + between(random, -0.35, 0.35)) * cell,
          y: -(j + between(random, -0.35, 0.35)) * cell * COS,
        });
      }
      grid.push(row);
    }
    const segs: string[] = [];
    for (let j = 0; j < rows; j++) {
      for (let i = 0; i < cols; i++) {
        const p = grid[j]?.[i];
        const east = grid[j]?.[i + 1];
        const north = grid[j + 1]?.[i];
        if (!p) continue;
        if (east && random() < 0.86)
          segs.push(`M ${f(p.x)} ${f(p.y)} L ${f(east.x)} ${f(east.y)}`);
        if (north && random() < 0.8)
          segs.push(`M ${f(p.x)} ${f(p.y)} L ${f(north.x)} ${f(north.y)}`);
      }
    }
    crackle = segs.join(" ");
  }

  const crawl: { x: number; y: number; rx: number; ry: number }[] = [];
  const islands = params.crawl < 0.3 ? 0 : Math.round(params.crawl * 9);
  for (let k = 0; k < islands; k++) {
    const y = between(random, params.dip + 8, top * 0.92);
    const r = radiusAt(section, y);
    crawl.push({
      x: f(between(random, -0.7, 0.7) * r),
      y: f(-y * COS),
      rx: f(between(random, 2, 6.5)),
      ry: f(between(random, 1.4, 4)),
    });
  }

  const ringLines: string[] = [];
  for (let y = params.rings.pitch; y < top - 4; y += params.rings.pitch) {
    const r = radiusAt(section, y);
    if (r < 2) continue;
    ringLines.push(
      `M ${f(-r)} ${f(-y * COS)} A ${f(r)} ${f(r * SIN)} 0 0 0 ${f(r)} ${f(-y * COS)}`
    );
  }

  const innerRim = Math.min(points[inside]?.r ?? rim * 0.9, rim - 1);
  // Through the mouth you see the far inside wall: lit glaze at the lip,
  // falling into shade with depth, darker in a deep narrow pot than in an
  // open bowl whose floor catches the light.
  const floorY = points[points.length - 1]?.y ?? 0;
  const depth = Math.min(1, (top - floorY) / Math.max(1, innerRim * 2.2));
  // The inside as the shader lights it: the far wall faces the window,
  // in its own shade (0.45 deep down to 0.85 at the lip), deeper still in
  // a narrow pot than in an open bowl whose floor catches the light.
  // Over the near lip the camera sees only so far down the far wall: for a
  // narrow neck a few mm, all of it the thin, broken glaze at the lip
  // (tenmoku's rust), so its mouth reads as a broad rust lip, not a dark
  // hole; an open bowl shows the wall falling into its glaze and shade.
  const seen = (2 * innerRim * SIN) / COS;
  const well = [0, 0.35, 1].map((offset) => {
    const d = offset * seen;
    // The glaze thins over the lip and thickens slowly down the wall: the
    // few mm a narrow neck shows stay rust, as on the live pot.
    const thick = Math.min(0.75, 0.1 + d / 40);
    // The far wall faces the window: lit as the lip at its top.
    const shade = 1 - (0.25 + 0.15 * depth) * Math.min(1, d / 50);
    return {
      offset,
      color: lit(glazeTone(params, thick), 0.6, 0.3, 10, shade),
    };
  });
  // Behind the cut the whole inside shows, in its own shade: thick glaze
  // falling to the pool on the floor.
  const hollow = [
    { offset: 0, color: lit(glazeTone(params, 0.45), 0.6, 0.3, 10, 0.85) },
    {
      offset: 0.55,
      color: lit(glazeTone(params, 0.75), 0.6, 0.3, 10, 0.7 - 0.15 * depth),
    },
    { offset: 1, color: lit(glaze.pool, 0.6, 0.3, 10, 0.55 - 0.2 * depth) },
  ];
  return {
    params,
    section,
    viewBox,
    span,
    body,
    glazed,
    mouth: {
      // The rolled lip is broad seen from just above: the opening shows
      // as a narrower ellipse set toward its back, as on the live pot.
      rx: f(innerRim * 0.94),
      ry: f(innerRim * SIN * 0.62),
      cy: f(rimY),
      openCy: f(rimY - innerRim * SIN * 0.3),
      lip: { rx: f(rim), ry: f(rim * SIN) },
    },
    shadow: {
      rx: f(section.radius * 1.05),
      ry: f(section.radius * SIN * 1.6 + 3),
    },
    bands,
    shine,
    across: ACROSS,
    window: WINDOW,
    top: f(-top * COS),
    width: f(width),
    speckles,
    crackle,
    crawl,
    rings: ringLines.join(" "),
    inside: well,
    hollow,
    colors: {
      clay: clay.fired,
      fired: lit(clay.fired, 1, 0, 10),
      mottle: lit(glazeTone(params, 0.9), 1, 0, 10),
      // A pale glaze runs thick paler still: there the patches are faint.
      mottleOpacity: lum(glazes[params.glaze].base) < 0.2 ? 1 : 0.35,
      iron: clay.iron,
      lip: glazeTone(params, 0.1),
      rim: bands[bands.length - 1]?.color ?? glazeTone(params, 0.1),
      pool: glaze.pool,
      gloss: glaze.gloss,
    },
  };
}

/**
 * The plate for a scene board, or null when the board is not a vessel;
 * `glaze` dips it in another glaze from the shelf (a test tile).
 */
export function plateOfBoard(
  board: string | null,
  glaze?: GlazeId | null
): Plate | null {
  const input = decodeVessel(board);
  if (!input) return null;
  const params = vesselParams(input);
  return drawPlate(glaze ? { ...params, glaze } : params);
}
