import { hashString } from "./hash";
import type { Placed } from "./layout";

/** Value noise on an integer lattice, smooth between points, -1..1. */
function lattice(seed: number, x: number, y: number, z: number): number {
  let h = seed ^ Math.imul(x, 0x27d4eb2d) ^ Math.imul(y, 0x165667b1);
  h = Math.imul(h ^ Math.imul(z, 0x1b873593), 0x85ebca6b);
  h ^= h >>> 13;
  h = Math.imul(h, 0xc2b2ae35);
  h ^= h >>> 16;
  return ((h >>> 0) / 4294967295) * 2 - 1;
}

const fade = (t: number) => t * t * (3 - 2 * t);
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

export function noise3(seed: number, x: number, y: number, z: number) {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const iz = Math.floor(z);
  const fx = fade(x - ix);
  const fy = fade(y - iy);
  const fz = fade(z - iz);
  const c = (dx: number, dy: number, dz: number) =>
    lattice(seed, ix + dx, iy + dy, iz + dz);
  return mix(
    mix(mix(c(0, 0, 0), c(1, 0, 0), fx), mix(c(0, 1, 0), c(1, 1, 0), fx), fy),
    mix(mix(c(0, 0, 1), c(1, 0, 1), fx), mix(c(0, 1, 1), c(1, 1, 1), fx), fy),
    fz
  );
}

/**
 * A point on the stone's surface for a unit direction (dx, dy, dz) from its
 * heart, in world space. An ellipsoid of the footprint and height, set into
 * the gravel to its widest girth, with two octaves of lumps cut by its seed; then shaped by
 * form: a standing stone narrows as it rises, a table stone is sheared off
 * flat, a reclining one leans along its length. Writes into `out`.
 */
export function surfacePoint(
  stone: Placed,
  dx: number,
  dy: number,
  dz: number,
  out: [number, number, number]
): [number, number, number] {
  const seed = stone.seed ^ hashString(stone.form);
  const lump =
    1 +
    0.16 * noise3(seed, dx * 1.6 + 3.1, dy * 1.6, dz * 1.6) +
    0.06 * noise3(seed + 7, dx * 4.2, dy * 4.2 + 1.3, dz * 4.2) +
    0.025 * noise3(seed + 13, dx * 9.5, dy * 9.5, dz * 9.5 + 2.7);
  let x = dx * stone.rx * lump;
  let z = dz * stone.rz * lump;
  let y = dy * stone.height * lump;
  if (stone.form === "standing") {
    const rise = Math.max(0, dy);
    x *= 1 - 0.32 * rise;
    z *= 1 - 0.32 * rise;
    x += rise * rise * stone.rx * 0.18;
  } else if (stone.form === "flat") {
    const cap = stone.height * 0.62;
    if (y > cap) y = cap + (y - cap) * 0.12;
  } else if (stone.form === "reclining") {
    y *= 0.85 + 0.3 * Math.max(0, dx);
  } else {
    x += Math.max(0, dy) * stone.rx * 0.22;
  }
  const c = Math.cos(stone.angle);
  const s = Math.sin(stone.angle);
  out[0] = stone.x + c * x - s * z;
  out[1] = y;
  out[2] = stone.z + s * x + c * z;
  // Below the gravel line the stone is hidden; keep it just under.
  if (out[1] < -0.02) out[1] = -0.02;
  return out;
}
