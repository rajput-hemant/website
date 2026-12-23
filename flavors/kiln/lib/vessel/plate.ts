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

/**
 * A dark glaze as the live pot shows it: the key light lifts it and its
 * thin colour (tenmoku's rust) breaks through, where flat paper would read
 * it near black. Lighter glazes are left as they are.
 */
function lifted(params: VesselParams, hex: string): string {
  const n = Number.parseInt(hex.slice(1), 16);
  const lum =
    (0.2126 * ((n >> 16) & 255) +
      0.7152 * ((n >> 8) & 255) +
      0.0722 * (n & 255)) /
    255;
  if (lum >= 0.26) return hex;
  return mixHex(
    hex,
    glazes[params.glaze].thin,
    Math.min(0.36, (0.26 - lum) * 2.6)
  );
}

export type Plate = {
  params: VesselParams;
  section: Section;
  viewBox: string;
  /** Stage height in mm. */
  span: number;
  body: string;
  glazed: string;
  mouth: { rx: number; ry: number; cy: number };
  shadow: { rx: number; ry: number };
  /** The glaze's colour by height, foot (0) to lip (1). */
  bands: readonly { offset: number; color: string }[];
  /** Light by height from the wall's slope: negative is shade. */
  light: readonly { offset: number; value: number }[];
  /** y of the lip in plate units (negative is up). */
  top: number;
  width: number;
  speckles: readonly { x: number; y: number; r: number }[];
  crackle: string;
  crawl: readonly { x: number; y: number; rx: number; ry: number }[];
  rings: string;
  /** The far inside wall seen through the mouth, lip (0) to depth (1). */
  inside: readonly { offset: number; color: string }[];
  colors: {
    clay: string;
    iron: string;
    lip: string;
    pool: string;
    gloss: number;
  };
};

const f = (n: number) => Math.round(n * 100) / 100;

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
  const light: { offset: number; value: number }[] = [];
  for (let i = 0; i < outside.length; i += step) {
    const p = outside[i];
    if (!p) continue;
    const offset = f(Math.min(1, Math.max(0, p.y / top)));
    bands.push({ offset, color: lifted(params, glazeTone(params, p.thick)) });
    light.push({ offset, value: f(p.ny) });
  }

  const random = generator(params.seed ^ 0x9e3779b9);
  const clay = clays[params.clay];
  const glaze = glazes[params.glaze];

  const speckles: { x: number; y: number; r: number }[] = [];
  const count = Math.round(params.speckle * 140 * (top / 200));
  for (let k = 0; k < count; k++) {
    const y = between(random, 2, top - 2);
    const r = radiusAt(section, y);
    const x = between(random, -0.94, 0.94) * r;
    speckles.push({
      x: f(x),
      y: f(-y * COS),
      r: f(between(random, 0.35, 1.05)),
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
  // Shade is warm umber, never grey: a pale glaze in shadow stays a glaze.
  const shade = "#2a1c10";
  const well = [
    { offset: 0, color: mixHex(glazeTone(params, 0.45), shade, 0.12) },
    {
      offset: 0.55,
      color: mixHex(glazeTone(params, 0.75), shade, 0.2 + 0.25 * depth),
    },
    { offset: 1, color: mixHex(glaze.pool, shade, 0.3 + 0.4 * depth) },
  ];

  return {
    params,
    section,
    viewBox,
    span,
    body,
    glazed,
    mouth: { rx: f(innerRim), ry: f(innerRim * SIN), cy: f(rimY) },
    shadow: {
      rx: f(section.radius * 1.05),
      ry: f(section.radius * SIN * 1.6 + 3),
    },
    bands,
    light,
    top: f(-top * COS),
    width: f(width),
    speckles,
    crackle,
    crawl,
    rings: ringLines.join(" "),
    inside: well,
    colors: {
      clay: clay.fired,
      iron: clay.iron,
      lip: glazeTone(params, 0.1),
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
