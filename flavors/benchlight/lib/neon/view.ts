import { pt, type Pt } from "./path";
import { sheetOf, type Sheet } from "./pattern";
import type { Sign } from "./sign";
import { FACE } from "./tube";

/** The camera's lean from straight down, radians: a bender's eye over the bench. */
export const TILT = 0.3;
/** The lens, vertical field in degrees, at the reference frame. */
const FOV = 28;
/** The narrowest frame the eye is placed for; a narrower one widens the lens. */
const REF_ASPECT = 1.5;
/** Projected units to drawing units in the poster (whole units are fine enough). */
export const VIEW_UNIT = 2000;
/** The narrowest and widest a phone's bench is framed to its sign. */
export const PHONE_ASPECT: readonly [number, number] = [1.25, 3.2];

const SIN = Math.sin(TILT);
const COS = Math.cos(TILT);

/**
 * Where the bender's eye is for a sign, the same for every frame: the
 * live bench's camera and the drawn bench's projection both come from it,
 * so the two line up exactly at the hand-off. A frame of another shape
 * changes only the lens (a uniform zoom about the centre), never the eye,
 * which is what an SVG's `xMidYMid meet` does to the drawing.
 */
export type View = {
  eye: Pt;
  target: Pt;
  /** Eye to target. */
  distance: number;
  /**
   * The frame's half width and half height, projected (tangents of the
   * half angles): the sheet's paper and the sign's face both inside.
   */
  hw: number;
  hh: number;
};

/** A point seen from the eye: x right, y up, in tangents; depth along the look. */
export function project(
  view: View,
  x: number,
  y: number,
  z: number,
  out: { x: number; y: number; depth: number } = { x: 0, y: 0, depth: 1 }
) {
  const vx = x - view.eye.x;
  const vy = y - view.eye.y;
  const vz = z - view.eye.z;
  const depth = vy * SIN - vz * COS;
  const d = depth > 1e-6 ? depth : 1e-6;
  out.x = vx / d;
  out.y = (vy * COS + vz * SIN) / d;
  out.depth = d;
  return out;
}

export function viewOf(sign: Sign): View {
  const s = sheetOf(sign);
  const fw = s.x1 - s.x0;
  const fh = s.y1 - s.y0;
  const half = Math.tan((FOV * Math.PI) / 360);
  const distance = Math.max(
    (fh * 0.5 * COS) / half,
    (fw * 0.5) / (half * REF_ASPECT)
  );
  const target = pt((s.x0 + s.x1) / 2, (s.y0 + s.y1) / 2, FACE * 0.4);
  const eye = pt(
    target.x,
    target.y - distance * SIN,
    target.z + distance * COS
  );
  const view: View = { eye, target, distance, hw: 0, hh: 0 };
  const p = { x: 0, y: 0, depth: 1 };
  for (const x of [s.x0, s.x1])
    for (const y of [s.y0, s.y1])
      for (const z of [0, FACE]) {
        project(view, x, y, z, p);
        view.hw = Math.max(view.hw, Math.abs(p.x));
        view.hh = Math.max(view.hh, Math.abs(p.y));
      }
  return view;
}

/** The half height the lens must take in for a frame of `aspect`. */
export const halfHeight = (view: View, aspect: number) =>
  Math.max(view.hh, view.hw / Math.max(0.1, aspect));

/** The vertical field, degrees, for a frame of `aspect`. */
export const fovOf = (view: View, aspect: number) =>
  (Math.atan(halfHeight(view, aspect)) * 360) / Math.PI;

/** A phone's bench framed to its sign, within the limits. */
export const phoneAspect = (view: View) =>
  Math.min(
    PHONE_ASPECT[1],
    Math.max(PHONE_ASPECT[0], view.hw / Math.max(1e-6, view.hh))
  );

/**
 * The farthest a hand walks the eye round the bench (`yaw`, about the
 * bench's normal through the sign's centre) and leans it in or out
 * (`pitch`), radians. The paper is laid to cover the frame at every point
 * of that walk, so no edge of it shows at the end of one.
 */
export const WALK = { yaw: 0.42, pitch: 0.16 };

/**
 * The eye walked round the sign's centre by `yaw` and leant by `pitch`,
 * as the live camera places it. Writes `out`.
 */
export function walkedEye(view: View, yaw: number, pitch: number, out: Pt) {
  const { eye, target } = view;
  const ox = eye.x - target.x;
  const oy = eye.y - target.y;
  const oz = eye.z - target.z;
  const reach = Math.hypot(ox, oy);
  const lean = Math.atan2(reach, oz) + pitch;
  const len = Math.hypot(reach, oz);
  const hx = reach > 1e-6 ? ox / reach : 0;
  const hy = reach > 1e-6 ? oy / reach : -1;
  const r = Math.sin(lean) * len;
  const c = Math.cos(yaw);
  const sn = Math.sin(yaw);
  out.x = target.x + (hx * c - hy * sn) * r;
  out.y = target.y + (hx * sn + hy * c) * r;
  out.z = target.z + Math.cos(lean) * len;
  return out;
}

/**
 * The paper seen in a frame of `aspect`, on the bench (z = 0): the four
 * corners of the view laid down on it, from the home eye and from each
 * end of the walk (`walk`, none by default), with the sign's own sheet,
 * and a little over, so no edge of the paper is ever in view.
 */
export function paperOf(
  view: View,
  sign: Sign,
  aspect: number,
  walk: { yaw: number; pitch: number } = { yaw: 0, pitch: 0 }
): Sheet {
  const v = halfHeight(view, aspect);
  const u = v * aspect;
  const s = sheetOf(sign);
  let { x0, y0, x1, y1 } = s;
  const { target } = view;
  const eye = pt(0, 0, 0);
  const yaws = walk.yaw > 0 ? [-walk.yaw, 0, walk.yaw] : [0];
  const pitches = walk.pitch > 0 ? [-walk.pitch, 0, walk.pitch] : [0];
  for (const yaw of yaws)
    for (const pitch of pitches) {
      walkedEye(view, yaw, pitch, eye);
      // The camera's axes, as a look-at with y up builds them.
      let zx = eye.x - target.x;
      let zy = eye.y - target.y;
      let zz = eye.z - target.z;
      const zl = Math.hypot(zx, zy, zz) || 1;
      zx /= zl;
      zy /= zl;
      zz /= zl;
      // x = up (0, 1, 0) cross z
      let xx = zz;
      let xz = -zx;
      const xl = Math.hypot(xx, xz) || 1;
      xx /= xl;
      xz /= xl;
      // y = z cross x (x has no y part)
      const yx = zy * xz;
      const yy = zz * xx - zx * xz;
      const yz = -zy * xx;
      for (const sx of [-u, u])
        for (const sy of [-v, v]) {
          // The ray through that corner: forward, right and up.
          const dx = -zx + sx * xx + sy * yx;
          const dy = -zy + sy * yy;
          const dz = -zz + sx * xz + sy * yz;
          if (dz >= -1e-6) continue;
          const t = -eye.z / dz;
          const x = eye.x + dx * t;
          const y = eye.y + dy * t;
          x0 = Math.min(x0, x);
          x1 = Math.max(x1, x);
          y0 = Math.min(y0, y);
          y1 = Math.max(y1, y);
        }
    }
  const padX = (x1 - x0) * 0.04;
  const padY = (y1 - y0) * 0.06;
  return { x0: x0 - padX, y0: y0 - padY, x1: x1 + padX, y1: y1 + padY };
}

/**
 * The sign a phone's bench opens on, of those offered: the one that
 * frames closest to a phone's narrow stage (a short legend, bent large),
 * the first of equals; -1 when none is offered.
 */
export function phoneSign(
  signs: readonly Sign[],
  offered: (sign: Sign) => boolean = () => true
): number {
  let best = -1;
  let bestAspect = Infinity;
  for (const sign of signs) {
    if (!offered(sign)) continue;
    const view = viewOf(sign);
    const aspect = view.hw / Math.max(1e-6, view.hh);
    if (aspect < bestAspect - 1e-6) {
      best = sign.index;
      bestAspect = aspect;
    }
  }
  return best;
}
