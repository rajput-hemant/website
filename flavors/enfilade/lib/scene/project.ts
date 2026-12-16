import { fitFov, type Vantage, type Vec3 } from "./hall";

/**
 * A pinhole camera in plain arithmetic, so the drawn plates can be cast from
 * the same vantage points the 3D camera stands at. Right-handed, +y up,
 * looking from `position` at `target`, the same as three.js's lookAt.
 */
export type Projector = {
  /** A world point in camera space: x right, y up, z toward the viewer. */
  toCamera: (p: Vec3) => Vec3;
  /** A camera-space point on the plate, or null behind the near plane. */
  toPlate: (c: Vec3) => readonly [number, number] | null;
  /** A world polygon as an SVG points list, clipped to the near plane; null when nothing of it lands on the plate. */
  polygon: (points: readonly Vec3[]) => string | null;
  /** Plate pixels per metre at a world point's depth, 0 behind the camera. */
  scaleAt: (p: Vec3) => number;
  width: number;
  height: number;
};

const NEAR = 0.05;

const sub = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a: Vec3, b: Vec3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: Vec3, b: Vec3): Vec3 => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
const unit = (a: Vec3): Vec3 => {
  const l = Math.hypot(a[0], a[1], a[2]) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
};

const round = (n: number) => Math.round(n * 10) / 10;

export function projector(
  view: Vantage,
  width: number,
  height: number,
  /**
   * The narrowest frame the lens opens for: a tall plate wider than this
   * keeps the composed height and lets the sides crop, so the work stays
   * large on a phone instead of shrinking to fit the whole room.
   */
  minAspect = 0
): Projector {
  const back = unit(sub(view.position, view.target));
  const right = unit(cross([0, 1, 0], back));
  const up = cross(back, right);
  const fov = fitFov(
    view.fov,
    Math.max(minAspect, width / Math.max(1, height))
  );
  const focal = height / 2 / Math.tan(((fov / 2) * Math.PI) / 180);

  const toCamera = (p: Vec3): Vec3 => {
    const d = sub(p, view.position);
    return [dot(d, right), dot(d, up), dot(d, back)];
  };
  const toPlate = (c: Vec3): readonly [number, number] | null => {
    const depth = -c[2];
    if (depth < NEAR) return null;
    return [
      width / 2 + (c[0] * focal) / depth,
      height / 2 - (c[1] * focal) / depth,
    ];
  };

  /** Sutherland-Hodgman against the one plane that matters: z = -NEAR. */
  const clip = (points: readonly Vec3[]): Vec3[] => {
    const out: Vec3[] = [];
    const inside = (p: Vec3) => -p[2] >= NEAR;
    for (let i = 0; i < points.length; i++) {
      const a = points[i];
      const b = points[(i + 1) % points.length];
      if (!a || !b) continue;
      const ia = inside(a);
      const ib = inside(b);
      if (ia) out.push(a);
      if (ia !== ib) {
        const t = (-NEAR - a[2]) / (b[2] - a[2]);
        out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, -NEAR]);
      }
    }
    return out;
  };

  const polygon = (points: readonly Vec3[]) => {
    const clipped = clip(points.map(toCamera));
    if (clipped.length < 3) return null;
    const flat: string[] = [];
    let left = Infinity;
    let right = -Infinity;
    let top = Infinity;
    let bottom = -Infinity;
    for (const c of clipped) {
      const p = toPlate(c);
      if (!p) return null;
      left = Math.min(left, p[0]);
      right = Math.max(right, p[0]);
      top = Math.min(top, p[1]);
      bottom = Math.max(bottom, p[1]);
      flat.push(`${round(p[0])},${round(p[1])}`);
    }
    // Wholly off the plate: nothing to draw, so nothing to send.
    if (right < 0 || left > width || bottom < 0 || top > height) return null;
    return flat.join(" ");
  };

  const scaleAt = (p: Vec3) => {
    const depth = -toCamera(p)[2];
    return depth < NEAR ? 0 : focal / depth;
  };

  return { toCamera, toPlate, polygon, scaleAt, width, height };
}
