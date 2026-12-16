/** Plain 3D vectors for the generator. It runs once per specimen, so clarity beats reuse. */
export type Vec3 = {
  readonly x: number;
  readonly y: number;
  readonly z: number;
};

export const vec = (x: number, y: number, z: number): Vec3 => ({ x, y, z });

export const UP = vec(0, 1, 0);

export const add = (a: Vec3, b: Vec3): Vec3 =>
  vec(a.x + b.x, a.y + b.y, a.z + b.z);

export const sub = (a: Vec3, b: Vec3): Vec3 =>
  vec(a.x - b.x, a.y - b.y, a.z - b.z);

export const scale = (a: Vec3, s: number): Vec3 =>
  vec(a.x * s, a.y * s, a.z * s);

/** `a + b * s`. */
export const addScaled = (a: Vec3, b: Vec3, s: number): Vec3 =>
  vec(a.x + b.x * s, a.y + b.y * s, a.z + b.z * s);

export const dot = (a: Vec3, b: Vec3) => a.x * b.x + a.y * b.y + a.z * b.z;

export const cross = (a: Vec3, b: Vec3): Vec3 =>
  vec(a.y * b.z - a.z * b.y, a.z * b.x - a.x * b.z, a.x * b.y - a.y * b.x);

export const length = (a: Vec3) => Math.hypot(a.x, a.y, a.z);

export function normalize(a: Vec3): Vec3 {
  const l = length(a);
  return l > 1e-9 ? scale(a, 1 / l) : vec(0, 1, 0);
}

/** Two unit vectors perpendicular to `d` and to each other. */
export function basis(d: Vec3): { e1: Vec3; e2: Vec3 } {
  const ref = Math.abs(d.y) < 0.92 ? UP : vec(1, 0, 0);
  const e1 = normalize(cross(d, ref));
  return { e1, e2: normalize(cross(d, e1)) };
}

/** The direction `angle` radians off `d`, round it at `azimuth`. */
export function tilt(d: Vec3, angle: number, azimuth: number): Vec3 {
  const { e1, e2 } = basis(d);
  const around = add(
    scale(e1, Math.cos(azimuth)),
    scale(e2, Math.sin(azimuth))
  );
  return normalize(
    add(scale(d, Math.cos(angle)), scale(around, Math.sin(angle)))
  );
}
