/**
 * The tissue guard over a plate (the project page): a sheet of thin paper
 * bound at the spine, cut into `n` strips that each bend a little on the
 * one before, so the sheet curls instead of swinging like a board. `lift`
 * runs from 0 (laid flat over the plate) to 1 (turned up off it). The fold
 * travels from the free edge toward the spine as the sheet is lifted, so a
 * small lift curls the corner and a full one turns the whole sheet up past
 * edge-on, where it is out of the reader's way. Pure, so the server draws
 * the resting curl and the page's drag writes the same numbers.
 */

/** Strips across the tissue, spine to free edge. */
export const STRIPS = 10;

/** How far the free edge of a fully lifted tissue has turned about the spine, degrees. */
export const MOST = 150;

/**
 * The tissue as the page is first drawn: laid flat, one whole sheet (its
 * turned-up corner is drawn on the sheet, not curled from the strips, so
 * nothing is cut at a strip's edge while it lies still).
 */
export const RESTING = 0;

/** How wide the fold is, in strips. */
const SPREAD = 1.25;

/**
 * Past edge-on a strip would show as a hard line through the facing page:
 * it fades out between these turns, degrees. Its printed key goes first,
 * before the strip is steep enough for the letters to read as bars.
 */
const FACE_FROM = 80;
const FACE_GONE = 98;
const INK_FROM = 62;
const INK_GONE = 78;

/**
 * The bend at each joint, spine first, in degrees (positive turns the
 * free edge up toward the reader and over toward the spine, for strips
 * hinged on their spine side). They sum to the whole turn, `MOST * lift`.
 */
export function tissueBends(lift: number, n = STRIPS): number[] {
  const t = Math.max(0, Math.min(1, lift));
  const total = MOST * t;
  // The fold starts past the free edge and travels in past the spine, so
  // at the end even the strip at the spine has turned up past edge-on.
  const fold = (n - 0.5) * (1 - t) - t;
  const weights: number[] = [];
  let sum = 0;
  for (let k = 0; k < n; k++) {
    const x = (k - fold) / SPREAD;
    const w = Math.exp(-0.5 * x * x);
    weights.push(w);
    sum += w;
  }
  return weights.map((w) => (sum > 0 ? (total * w) / sum : 0));
}

/** 1 below `from`, 0 past `gone`, a straight fade between. */
const fade = (deg: number, from: number, gone: number) =>
  Math.max(0, Math.min(1, (gone - deg) / (gone - from)));

/**
 * One strip, placed on its own: how far its spine-side edge has moved
 * from where it lies flat (`x` across, `z` toward the reader, both in
 * strip widths), the turn it stands at (`deg`, the sum of the bends up to
 * it), and how much of its paper (`face`) and its printed key (`ink`)
 * still shows, and how far the joint at its free edge is bent (`seam`, 0
 * flat to 1 at a few degrees), which is how much paper it lays under its
 * neighbour's edge so a turned joint never opens a hairline of sky.
 */
export type StripPose = {
  x: number;
  z: number;
  deg: number;
  face: number;
  ink: number;
  seam: number;
};

/** A joint bent this far, degrees, laps its neighbour's edge in full. */
const SEAM_FULL = 4;

/**
 * Every strip's pose for a lift. Each strip is hinged on the free edge of
 * the one before it; walking the chain from the spine puts every strip in
 * place on its own, so the page draws them as flat siblings (one 3D turn
 * each under one perspective) rather than nested ten deep, which browsers
 * cull and hit-test unreliably.
 */
export function tissuePoses(lift: number, n = STRIPS): StripPose[] {
  const bends = tissueBends(lift, n);
  let hx = 0;
  let hz = 0;
  let turn = 0;
  return bends.map((bend, k) => {
    turn += bend;
    const pose = {
      x: hx + k,
      z: hz,
      deg: turn,
      face: fade(turn, FACE_FROM, FACE_GONE),
      ink: fade(turn, INK_FROM, INK_GONE),
      seam: Math.min(1, Math.abs(bends[k + 1] ?? 0) / SEAM_FULL),
    };
    const rad = (turn * Math.PI) / 180;
    hx -= Math.cos(rad);
    hz += Math.sin(rad);
    return pose;
  });
}

const fixed = (v: number, digits: number) => {
  const text = v.toFixed(digits);
  // "-0.000" and "0.000" are one place.
  return Number(text) === 0 ? (0).toFixed(digits) : text;
};

/** A pose as the strip's CSS custom properties. */
export function poseVars(pose: StripPose): {
  "--x": string;
  "--z": string;
  "--b": string;
  "--o": string;
  "--i": string;
  "--s": string;
} {
  return {
    "--x": fixed(pose.x, 3),
    "--z": fixed(pose.z, 3),
    "--b": `${fixed(pose.deg, 1)}deg`,
    "--o": fixed(pose.face, 2),
    "--i": fixed(pose.ink, 2),
    "--s": fixed(pose.seam, 2),
  };
}

/** Eases a lift between two values for the toggle: slow out of rest, settling in. */
export function easeLift(from: number, to: number, t: number): number {
  const k = Math.max(0, Math.min(1, t));
  const e = k < 0.5 ? 4 * k * k * k : 1 - (-2 * k + 2) ** 3 / 2;
  return from + (to - from) * e;
}

/** A strip turned less than this, degrees, still lies on the plate. */
const LIES_FLAT = 0.25;

/**
 * How many strips, counted from the spine, still lie flat on the plate:
 * the page draws those as one whole sheet (so no seam crosses them) and
 * only the curl beyond as strips.
 */
export function flatStrips(poses: readonly StripPose[]): number {
  let n = 0;
  for (const pose of poses) {
    if (Math.abs(pose.deg) >= LIES_FLAT) break;
    n++;
  }
  return n;
}
