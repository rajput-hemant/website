import {
  bladePoint,
  decodeGrowth,
  growSpecimen,
  type Blade,
  type MarkTone,
  type Specimen,
  type Tone,
} from "./grow";
import type { Vec3 } from "./vec";

/**
 * How the specimen is seen: one camera for the live scene and the static
 * plate. A narrow field of view keeps it close to the orthographic view of
 * a botanical plate; the plate projects with the same numbers, so the
 * poster and the first live frame line up.
 */
export const VIEW = {
  fov: 18,
  distance: 14,
  /** The world tips this far about X: a slight look down onto the sheet. */
  pitch: 0.12,
  /** Breathing room round the plant, as a share of its projected size. */
  pad: 0.08,
};

export const FOCAL = 1 / Math.tan((VIEW.fov * Math.PI) / 360);

/** SVG units per focal unit. */
export const K = 1000;

/** The turn a specimen rests at, from its seed: each plant shows its best side. */
export function restYaw(seed: number): number {
  return (((seed >>> 5) % 1000) / 1000 - 0.5) * 1.1;
}

/** The visible box, in focal units (vertical half-height of the frustum is 1). */
export type Frame = { cu: number; cv: number; width: number; height: number };

export type Projector = (p: Vec3) => { u: number; v: number; depth: number };

/** Projects plant-space points the way the scene's camera does at rest. */
export function projector(yaw: number, centerY: number): Projector {
  const cy = Math.cos(yaw);
  const sy = Math.sin(yaw);
  const cp = Math.cos(VIEW.pitch);
  const sp = Math.sin(VIEW.pitch);
  return (p) => {
    const x1 = cy * p.x + sy * p.z;
    const z1 = -sy * p.x + cy * p.z;
    const y1 = p.y - centerY;
    const y2 = cp * y1 - sp * z1;
    const z2 = sp * y1 + cp * z1;
    const depth = VIEW.distance - z2;
    return { u: (FOCAL * x1) / depth, v: (FOCAL * y2) / depth, depth };
  };
}

/** Steps along a blade's midrib when drawing it. */
const STEPS = { full: 8, thumb: 5 };

function bladeOutline(blade: Blade, steps: number): Vec3[] {
  const left: Vec3[] = [];
  const right: Vec3[] = [];
  for (let i = 0; i <= steps; i++) {
    const u = i / steps;
    left.push(bladePoint(blade, u, -1));
    right.push(bladePoint(blade, u, 1));
  }
  return [...left, ...right.reverse()];
}

/** Every point that shapes the plant's silhouette. */
export function silhouette(specimen: Specimen): Vec3[] {
  const points: Vec3[] = [];
  for (const s of specimen.stems) points.push(s.a, s.b);
  for (const b of specimen.blades) {
    for (const u of [0, 0.5, 1]) {
      points.push(bladePoint(b, u, -1), bladePoint(b, u, 1));
    }
  }
  for (const m of specimen.marks) {
    if (m.tone !== "seed") points.push(...m.points);
  }
  return points;
}

/** The vertical middle of the plant, which the scene centres on. */
export function centerOf(specimen: Specimen): number {
  let min = Infinity;
  let max = -Infinity;
  for (const p of silhouette(specimen)) {
    min = Math.min(min, p.y);
    max = Math.max(max, p.y);
  }
  return (min + max) / 2;
}

/** The padded box the plant fills at rest, shared by the plate's viewBox and the scene's view offset. */
export function frameOf(specimen: Specimen): Frame {
  const project = projector(restYaw(specimen.params.seed), centerOf(specimen));
  let minU = Infinity;
  let maxU = -Infinity;
  let minV = Infinity;
  let maxV = -Infinity;
  for (const p of silhouette(specimen)) {
    const { u, v } = project(p);
    minU = Math.min(minU, u);
    maxU = Math.max(maxU, u);
    minV = Math.min(minV, v);
    maxV = Math.max(maxV, v);
  }
  const pad = VIEW.pad * Math.max(maxU - minU, maxV - minV);
  return {
    cu: (minU + maxU) / 2,
    cv: (minV + maxV) / 2,
    width: maxU - minU + pad * 2,
    height: maxV - minV + pad * 2,
  };
}

/**
 * The region of a full frame of `aspect` (width / height, the slot's) that
 * shows `frame` whole and centred, like SVG's `xMidYMid meet`. Feed it to
 * `PerspectiveCamera.setViewOffset` with a full size of `2 * aspect * S` by
 * `2 * S`.
 */
export function viewOffset(frame: Frame, aspect: number, S = 1000) {
  const wide = frame.width / frame.height > aspect;
  const halfW = wide ? frame.width / 2 : (frame.height / 2) * aspect;
  const halfH = wide ? frame.width / 2 / aspect : frame.height / 2;
  return {
    fullWidth: 2 * aspect * S,
    fullHeight: 2 * S,
    x: (frame.cu - halfW + aspect) * S,
    y: (1 - (frame.cv + halfH)) * S,
    width: 2 * halfW * S,
    height: 2 * halfH * S,
  };
}

export type PlateFill = { d: string; tone: Tone };
export type PlateStroke = { d: string; width: number };
export type PlateLines = {
  d: string;
  tone: Exclude<MarkTone, "seed"> | "vein";
};

export type PlateDrawing = {
  viewBox: string;
  /** Stems, by stroke width in viewBox units. */
  stems: PlateStroke[];
  /** One closed outline per blade, back to front. */
  blades: PlateFill[];
  /** Roots, veins, stamens and seed heads, by tone. */
  lines: PlateLines[];
  /** One season's growth, in viewBox units: the scale bar. */
  season: number;
};

export type PlateParts = Pick<PlateDrawing, "stems" | "blades" | "lines">;

/**
 * The plant's parts as SVG path data, through `project`: stems by stroke
 * width (a stem's radius times `girth`, for a plant drawn at a scale),
 * blades back to front, and the fine lines by tone. `thumb` drops the veins
 * and coarsens the outlines for small plates.
 */
export function plateParts(
  specimen: Specimen,
  project: Projector,
  detail: "full" | "thumb" = "full",
  girth = 1,
  digits = detail === "full" ? 1 : 0
): PlateParts {
  const f = (n: number) => Number(n.toFixed(digits));
  const xy = (p: Vec3) => {
    const { u, v } = project(p);
    return `${f(u * K)} ${f(-v * K)}`;
  };
  const depthOf = (p: Vec3) => project(p).depth;

  const stems = new Map<number, string[]>();
  const lines = new Map<Exclude<MarkTone, "seed"> | "vein", string[]>();
  const push = <T>(map: Map<T, string[]>, key: T, d: string) => {
    const list = map.get(key);
    if (list) list.push(d);
    else map.set(key, [d]);
  };

  for (const s of specimen.stems) {
    if (s.order < 0) {
      push(lines, "ink", `M${xy(s.a)}L${xy(s.b)}`);
      continue;
    }
    const r = ((s.r0 + s.r1) / 2) * girth;
    const width = Math.max(
      1.2,
      Math.round(((2 * r * FOCAL) / depthOf(s.a)) * K * 2) / 2
    );
    push(stems, width, `M${xy(s.a)}L${xy(s.b)}`);
  }

  const steps = STEPS[detail];
  const blades = specimen.blades
    .map((blade) => ({ blade, depth: depthOf(blade.base) }))
    .sort((a, b) => b.depth - a.depth)
    .map(({ blade }): PlateFill => {
      const outline = bladeOutline(blade, steps);
      return {
        d: `M${outline.map(xy).join("L")}Z`,
        tone: blade.tone,
      };
    });

  if (detail === "full") {
    for (const blade of specimen.blades) {
      if (blade.shape === "petal") continue;
      const mid: string[] = [];
      for (let i = 0; i <= steps; i++)
        mid.push(xy(bladePoint(blade, i / steps, 0)));
      push(lines, "vein", `M${mid.join("L")}`);
      for (let k = 1; k <= blade.veins; k++) {
        const u = (k / (blade.veins + 1)) * 0.82 + 0.06;
        const from = xy(bladePoint(blade, u, 0));
        const reach = Math.min(1, u + 0.16);
        push(
          lines,
          "vein",
          `M${from}L${xy(bladePoint(blade, reach, -0.82))}M${from}L${xy(bladePoint(blade, reach, 0.82))}`
        );
      }
    }
  }
  for (const m of specimen.marks) {
    // The plate shows the grown plant: the seed coat has gone.
    if (m.tone === "seed") continue;
    push(lines, m.tone, `M${m.points.map(xy).join("L")}`);
  }

  return {
    stems: [...stems].map(([width, parts]) => ({ width, d: parts.join("") })),
    blades,
    lines: [...lines].map(([tone, parts]) => ({ tone, d: parts.join("") })),
  };
}

/**
 * The static botanical plate: the same plant projected flat, as SVG path
 * data. `thumb` drops the veins and coarsens the outlines for small plates.
 */
export function drawPlate(
  specimen: Specimen,
  detail: "full" | "thumb" = "full"
): PlateDrawing {
  const frame = frameOf(specimen);
  const project = projector(restYaw(specimen.params.seed), centerOf(specimen));
  const f = (n: number) => Number(n.toFixed(detail === "full" ? 1 : 0));
  const x = (frame.cu - frame.width / 2) * K;
  const y = -(frame.cv + frame.height / 2) * K;
  return {
    viewBox: `${f(x)} ${f(y)} ${f(frame.width * K)} ${f(frame.height * K)}`,
    ...plateParts(specimen, project, detail),
    season: f(((specimen.season * FOCAL) / VIEW.distance) * K),
  };
}

/** The plate for a slot's board, or null for a board that does not decode. */
export function plateOfBoard(
  board: string,
  detail: "full" | "thumb" = "full"
): PlateDrawing | null {
  const params = decodeGrowth(board);
  return params ? drawPlate(growSpecimen(params), detail) : null;
}
