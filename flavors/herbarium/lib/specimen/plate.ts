import {
  bladePoint,
  bladeU,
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

/**
 * Steps along a blade's midrib when drawing it: the full plate's margin is
 * a curve even under the hand lens at x6.
 */
const STEPS = { full: 18, thumb: 5 };
/** Points round each rounded end of a stem piece. */
const CAP = 4;

function bladeOutline(blade: Blade, steps: number): Vec3[] {
  const left: Vec3[] = [];
  const right: Vec3[] = [];
  for (let i = 0; i <= steps; i++) {
    const u = bladeU(i, steps);
    left.push(bladePoint(blade, u, -1));
    right.push(bladePoint(blade, u, 1));
  }
  return [...left, ...right.reverse()];
}

const lerp = (a: Vec3, b: Vec3, t: number): Vec3 => ({
  x: a.x + (b.x - a.x) * t,
  y: a.y + (b.y - a.y) * t,
  z: a.z + (b.z - a.z) * t,
});

/**
 * One path from many: a stroke that starts where the last one ended runs on
 * with a line, so a joint is written once, not twice.
 */
export function chain(parts: readonly string[]): string {
  let out = "";
  let end = "";
  for (const run of parts.join("").split("M")) {
    if (!run) continue;
    const points = run.split("L");
    out += points[0] === end ? `L${points.slice(1).join("L")}` : `M${run}`;
    // A closed run leaves the pen at its start: the next one moves again.
    end = run.endsWith("Z") ? "" : (points.at(-1) ?? "");
  }
  return out;
}

/** Where side vein `k` of `count` leaves the midrib and where it ends, on side `e`. */
function sideVein(blade: Blade, k: number, count: number, e: number) {
  const u = (k / (count + 1)) * 0.82 + 0.06;
  return {
    from: bladePoint(blade, u, 0),
    to: bladePoint(blade, Math.min(1, u + 0.16), 0.82 * e),
  };
}

/**
 * The fine detail the plate keeps for the hand lens, shown past x3: rungs
 * of tertiary veins across the blade, a little uneven, the looping vein
 * that runs inside the margin, and the short hairs along the margin. The
 * net is laid on at least five fields a side whatever the blade's own
 * lateral veins (a seedling's round leaf has one pair), so a small plant's
 * leaves hold as much to find, for their size, as a grown one's.
 */
function fineVeins(
  blade: Blade,
  hairs: number,
  xy: (p: Vec3) => string
): string {
  const parts: string[] = [];
  const n = Math.max(blade.veins, NET);
  for (const e of [-1, 1]) {
    // Where the blade has fewer laterals than the net, the rest are drawn
    // here as fine veins, so every rung runs between two veins.
    if (n > blade.veins) {
      for (let k = 1; k <= n; k++) {
        const v = sideVein(blade, k, n, e);
        parts.push(`M${xy(v.from)}L${xy(v.to)}`);
      }
    }
    for (let k = 0; k < n; k++) {
      // From the foot of the blade (k 0) up, field by field.
      const a = sideVein(blade, k, n, e);
      const b = sideVein(blade, k + 1, n, e);
      for (const [j, t] of [0.3, 0.55, 0.8].entries()) {
        // Each rung leans a little toward the tip, by its own amount.
        const lean = 0.06 * (((k * 7 + j * 3 + (e > 0 ? 5 : 0)) % 5) - 2);
        const p = lerp(a.from, a.to, t);
        const q = lerp(b.from, b.to, Math.min(0.95, Math.max(0.1, t + lean)));
        parts.push(`M${xy(p)}L${xy(q)}`);
      }
    }
    // The intramarginal vein, looping from vein end to vein end.
    const loop: string[] = [];
    for (let i = 0; i <= 12; i++) {
      const u = 0.14 + (0.8 * i) / 12;
      loop.push(xy(bladePoint(blade, u, 0.9 * e)));
    }
    parts.push(`M${loop.join("L")}`);
    // Hairs along the margin, standing out from it, a little uneven.
    for (let i = 0; i < hairs; i++) {
      const u = 0.08 + (0.84 * (i + 0.5)) / hairs;
      const reach = 1.05 + 0.03 * (((i * 5 + (e > 0 ? 2 : 0)) % 3) - 1);
      parts.push(
        `M${xy(bladePoint(blade, u, e))}L${xy(bladePoint(blade, u + 0.012, reach * e))}`
      );
    }
  }
  return parts.join("");
}

/** The fields a side the lens's net is laid on, at the least. */
const NET = 5;
/**
 * Hairs along each margin of a blade: a few hundred to a plant, so a
 * seedling's two leaves are fringed and a grown plant's many are not a
 * thicket (and the plate stays light).
 */
const hairsFor = (blades: number) =>
  Math.max(3, Math.min(16, Math.round(240 / Math.max(1, blades))));

/** See {@link PlateDrawing.stemFill}. */
function stemOutline(
  specimen: Specimen,
  project: Projector,
  girth: number,
  f: (n: number) => number
): string {
  const parts: string[] = [];
  for (const s of specimen.stems) {
    if (s.order < 0) continue;
    const a = project(s.a);
    const b = project(s.b);
    const ax = a.u * K;
    const ay = -a.v * K;
    const bx = b.u * K;
    const by = -b.v * K;
    const len = Math.hypot(bx - ax, by - ay);
    const dx = len > 1e-9 ? (bx - ax) / len : 0;
    const dy = len > 1e-9 ? (by - ay) / len : 1;
    const ha = Math.max(0.6, ((s.r0 * girth * FOCAL) / a.depth) * K);
    const hb = Math.max(0.6, ((s.r1 * girth * FOCAL) / b.depth) * K);
    const pts: string[] = [];
    // Down one side, round the far end, back up the other, round the near.
    for (let k = 0; k <= CAP; k++) {
      const t = (Math.PI * k) / CAP;
      const c = Math.cos(t);
      const sn = Math.sin(t);
      pts.push(
        `${f(bx + hb * (-dy * c + dx * sn))} ${f(by + hb * (dx * c + dy * sn))}`
      );
    }
    for (let k = 0; k <= CAP; k++) {
      const t = (Math.PI * k) / CAP;
      const c = Math.cos(t);
      const sn = Math.sin(t);
      pts.push(
        `${f(ax + ha * (dy * c - dx * sn))} ${f(ay + ha * (-dx * c - dy * sn))}`
      );
    }
    parts.push(`M${pts.join("L")}Z`);
  }
  return parts.join("");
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

export type PlateFill = {
  d: string;
  tone: Tone;
  /** The blade's place in the specimen's own list (the plate sorts them by depth). */
  leaf: number;
  /** On the full plate, the middle of its midrib (`MARK_AT`), in viewBox units. */
  mid?: string | undefined;
};

/** How far along a blade's midrib its mark is written: its middle, where it is widest. */
export const MARK_AT = 0.45;
export type PlateStroke = { d: string; width: number };
export type PlateLines = {
  d: string;
  /** "fine": the tertiary veins the hand lens finds past x3. */
  tone: Exclude<MarkTone, "seed"> | "vein" | "fine";
};

export type PlateDrawing = {
  viewBox: string;
  /** Stems, by stroke width in viewBox units (what a thumbnail draws). */
  stems: PlateStroke[];
  /**
   * The full plate's stems as one filled outline, every piece tapered from
   * its own radius to the next and its ends rounded, so the stem runs on
   * without a step where two pieces meet, even under the lens at x6. Empty
   * for a thumbnail, which strokes `stems`.
   */
  stemFill: string;
  /** One closed outline per blade, back to front. */
  blades: PlateFill[];
  /** Roots, veins, stamens and seed heads, by tone. */
  lines: PlateLines[];
  /** One season's growth, in viewBox units: the scale bar. */
  season: number;
};

export type PlateParts = Pick<
  PlateDrawing,
  "stems" | "stemFill" | "blades" | "lines"
>;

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

  const lines = new Map<PlateLines["tone"], string[]>();
  const push = <T>(map: Map<T, string[]>, key: T, d: string) => {
    const list = map.get(key);
    if (list) list.push(d);
    else map.set(key, [d]);
  };

  const stems = new Map<number, string[]>();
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
    .map((blade, leaf) => ({ blade, leaf, depth: depthOf(blade.base) }))
    .sort((a, b) => b.depth - a.depth)
    .map(({ blade, leaf }): PlateFill => {
      const outline = bladeOutline(blade, steps);
      return {
        d: `M${outline.map(xy).join("L")}Z`,
        tone: blade.tone,
        leaf,
        mid: detail === "full" ? xy(bladePoint(blade, MARK_AT, 0)) : undefined,
      };
    });

  if (detail === "full") {
    const hairs = hairsFor(specimen.blades.length);
    for (const blade of specimen.blades) {
      if (blade.shape === "petal") continue;
      const mid: string[] = [];
      for (let i = 0; i <= steps; i++)
        mid.push(xy(bladePoint(blade, bladeU(i, steps), 0)));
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
      push(lines, "fine", fineVeins(blade, hairs, xy));
    }
  }
  for (const m of specimen.marks) {
    // The plate shows the grown plant: the seed coat has gone.
    if (m.tone === "seed") continue;
    push(lines, m.tone, `M${m.points.map(xy).join("L")}`);
  }

  return {
    stems: [...stems].map(([width, parts]) => ({ width, d: chain(parts) })),
    stemFill: detail === "full" ? stemOutline(specimen, project, girth, f) : "",
    blades,
    lines: [...lines].map(([tone, parts]) => ({ tone, d: chain(parts) })),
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
