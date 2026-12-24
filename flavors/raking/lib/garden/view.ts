import { BAND } from "./field";
import { makeFrame, type Frame, type Vec3 } from "./frame";
import type { Placed } from "./layout";

/**
 * Where a plate is seen from. `garden`: seated on the veranda, the whole
 * garden (home and the projects index). `stone`: kneeling by the one
 * stone a project page is about, its neighbours behind it in the haze.
 * `above`: from the upper window, looking down on the raking (About).
 * `plan`: the resume's stone plan, one stone per skill group, seen from
 * above at a slant and turned by the visitor.
 */
export type View = "garden" | "stone" | "above" | "plan";

export const VIEWS: readonly View[] = ["garden", "stone", "above", "plan"];

export const isView = (v: unknown): v is View =>
  v === "garden" || v === "stone" || v === "above" || v === "plan";

/** The ways a bed is raked beyond its rings. */
export type Pattern = "rows" | "waves" | "chequer" | "diagonal";

export const PATTERN_NAME: Record<Pattern, string> = {
  rows: "raked in straight rows",
  waves: "raked in waves",
  chequer: "raked in a chequer",
  diagonal: "raked across",
};

/** The waves' height and length along a row, metres (shared with the shader). */
export const WAVE_AMP = 0.05;
export const WAVE_LENGTH = 0.62;

/** A wave row's offset from its straight line at x. */
export const waveAt = (x: number) =>
  WAVE_AMP * Math.sin((2 * Math.PI * x) / WAVE_LENGTH);

/** Squares of the chequer, metres a side. */
export const CHEQUER = 0.34;

/**
 * Is the segment from the eye to the stone crossed by another stone? Seen
 * from above (x, z), with a margin, and only between the two.
 */
function blocked(
  eye: Vec3,
  target: Vec3,
  own: Placed,
  stones: readonly Placed[]
): boolean {
  const ex = eye[0];
  const ez = eye[2];
  const dx = target[0] - ex;
  const dz = target[2] - ez;
  const len2 = dx * dx + dz * dz || 1;
  for (const s of stones) {
    if (s.index === own.index) continue;
    const t = ((s.x - ex) * dx + (s.z - ez) * dz) / len2;
    if (t <= 0 || t >= 0.92) continue;
    const px = ex + dx * t;
    const pz = ez + dz * t;
    if (Math.hypot(s.x - px, s.z - pz) < Math.max(s.rx, s.rz) + 0.08)
      return true;
  }
  return false;
}

/** Kneeling by one stone: it fills a third of the plate, the rest recede. */
export function stoneFrame(
  base: Frame,
  stone: Placed,
  stones: readonly Placed[]
): Frame {
  const tall = base.shape === "tall";
  const size = Math.max(stone.rx, stone.rz, stone.height * 1.1);
  const reach = size * (tall ? 5.4 : 6.6) + (tall ? 0.4 : 0.5);
  const target: Vec3 = [stone.x, stone.height * 0.38, stone.z];
  const lift = tall ? 0.42 : 0.3;
  // Turn round the stone until nothing stands between it and the eye.
  const turns = [0, -0.35, 0.35, -0.7, 0.7, -1.05, 1.05];
  let eye: Vec3 = [stone.x, target[1] + reach * lift, stone.z + reach];
  for (const turn of turns) {
    const candidate: Vec3 = [
      stone.x + Math.sin(turn) * reach,
      target[1] + reach * lift,
      stone.z + Math.cos(turn) * reach,
    ];
    if (!blocked(candidate, target, stone, stones)) {
      eye = candidate;
      break;
    }
  }
  const frame = makeFrame(base.shape, base.aspect, base.fov, eye, target);
  // A little haze behind the stone, so its neighbours read as further off.
  return { ...frame, fogNear: reach * 1.05, fogFar: reach * 3.2 };
}

/** From the upper window: the whole bed seen from high, nearly straight down. */
export function aboveFrame(base: Frame, stones: readonly Placed[]): Frame {
  let cx = 0;
  let cz = 0;
  for (const s of stones) {
    cx += s.x / Math.max(1, stones.length);
    cz += s.z / Math.max(1, stones.length);
  }
  let radius = 0.6;
  for (const s of stones)
    radius = Math.max(
      radius,
      Math.hypot(s.x - cx, s.z - cz) + Math.max(s.rx, s.rz) + BAND * 1.4
    );
  const tanHalf = Math.tan((base.fov * Math.PI) / 360);
  const reach = (radius / (tanHalf * Math.min(1, base.aspect))) * 1.02;
  const eye: Vec3 = [cx, reach * 0.95, cz + reach * 0.31];
  const frame = makeFrame(base.shape, base.aspect, base.fov, eye, [cx, 0, cz]);
  return {
    ...frame,
    overhead: true,
    rowGap: base.shape === "tall" ? 9 : 4.5,
    fogNear: reach * 1.6,
    fogFar: reach * 3.4,
  };
}
