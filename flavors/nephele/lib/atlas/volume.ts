import { flatBase, type Cloud } from "./cloud";
import { sequence } from "./hash";

/**
 * The cloud as a small 3D texture the live sky marches through: density in
 * the first channel and the light that reaches each cell from the sun in
 * the second, both baked here once per cloud and light, so the shader
 * takes two texture reads a step and nothing more. The grid spans the
 * cloud's box; the scene keeps one buffer per cloud it has shown.
 */
export const GRID: {
  readonly x: number;
  readonly y: number;
  readonly z: number;
} = { x: 64, y: 40, z: 24 };

export const VOXELS = GRID.x * GRID.y * GRID.z;

/** Extinction per km through the densest part of a cloud. */
export const SIGMA = 7;

const smooth = (t: number) => t * t * (3 - 2 * t);

/** The density at a point (km), 0..1, before the shader's erosion. */
export function densityAt(cloud: Cloud, x: number, y: number, z: number) {
  // A storm's heads are packed so close they merge into one column, as the
  // plate draws it: each mass is full nearly to its rim and the union of
  // them carries the field, so no single head reads as a ball.
  const merged = cloud.genus === "cumulonimbus";
  let keep = 1;
  let most = 0;
  for (const p of cloud.puffs) {
    const dx = x - p.x;
    const dy = y - p.y;
    const c = Math.cos(p.a);
    const s = Math.sin(p.a);
    const lx = (dx * c + dy * s) / p.rx;
    const ly = (-dx * s + dy * c) / p.ry;
    const lz = (z - p.z) / p.rz;
    const e = lx * lx + ly * ly + lz * lz;
    if (e >= 1) continue;
    const f = smooth(merged ? Math.min(1, (1 - e) * 1.3) : 1 - e) * p.d;
    keep *= 1 - f;
    most = Math.max(most, f);
  }
  // Mostly the strongest mass, so heads stay distinct with valleys between
  // them for the noise to cut into; a little of their union fills the core.
  let d = merged
    ? Math.min(1, most * 0.6 + (1 - keep) * 0.5)
    : Math.min(1, most * 0.8 + (1 - keep) * 0.35);
  if (flatBase(cloud.genus)) {
    // Condensation begins at one level: the base is cut flat.
    const soft = 0.03 + (cloud.top - cloud.base) * 0.02;
    d *= Math.min(1, Math.max(0, (y - cloud.base) / soft));
  }
  return d;
}

/**
 * Bakes the cloud into `out` (VOXELS * 2 bytes): density, then the share
 * of the light (towards `light`, a unit vector) that reaches the cell
 * through the cloud. Reuses `scratch` (VOXELS floats) for the densities.
 */
export function bakeVolume(
  cloud: Cloud,
  light: { x: number; y: number; z: number },
  out: Uint8Array,
  scratch: Float32Array
) {
  const { box } = cloud;
  const nx = GRID.x;
  const ny = GRID.y;
  const nz = GRID.z;
  const sx = (box.x1 - box.x0) / nx;
  const sy = (box.y1 - box.y0) / ny;
  const sz = (box.z1 - box.z0) / nz;
  for (let k = 0; k < nz; k++) {
    const z = box.z0 + (k + 0.5) * sz;
    for (let j = 0; j < ny; j++) {
      const y = box.y0 + (j + 0.5) * sy;
      for (let i = 0; i < nx; i++) {
        const x = box.x0 + (i + 0.5) * sx;
        scratch[i + nx * (j + ny * k)] = densityAt(cloud, x, y, z);
      }
    }
  }
  // One cell's step towards the light, in cells, and its length in km.
  const gx = light.x / sx;
  const gy = light.y / sy;
  const gz = light.z / sz;
  const most = Math.max(Math.abs(gx), Math.abs(gy), Math.abs(gz), 1e-6);
  const dx = gx / most;
  const dy = gy / most;
  const dz = gz / most;
  // A storm is lit through its depth as the plate draws it: its anvil
  // shades the column beneath only a little, so the tower stands grey-white.
  const stepKm = (cloud.genus === "cumulonimbus" ? 0.45 : 1) / most;
  for (let k = 0; k < nz; k++) {
    for (let j = 0; j < ny; j++) {
      for (let i = 0; i < nx; i++) {
        const at = i + nx * (j + ny * k);
        const d = scratch[at] ?? 0;
        out[at * 2] = Math.round(Math.min(1, d) * 255);
        if (d <= 0.002) {
          out[at * 2 + 1] = 255;
          continue;
        }
        let tau = 0;
        let px = i + 0.5 + dx;
        let py = j + 0.5 + dy;
        let pz = k + 0.5 + dz;
        while (px >= 0 && py >= 0 && pz >= 0 && px < nx && py < ny && pz < nz) {
          tau +=
            (scratch[
              Math.floor(px) + nx * (Math.floor(py) + ny * Math.floor(pz))
            ] ?? 0) *
            SIGMA *
            stepKm;
          if (tau > 8) break;
          px += dx;
          py += dy;
          pz += dz;
        }
        // Light scattered many times reaches further than the direct beam:
        // a second, gentler extinction keeps the deep parts from going black.
        const light =
          0.62 * Math.exp(-tau * 0.55) + 0.38 * Math.exp(-tau * 0.12);
        out[at * 2 + 1] = Math.round(light * 255);
      }
    }
  }
}

/** The side of the tiling noise texture, in cells. */
export const NOISE = 32;

/**
 * A tiling cloud noise, NOISE³ bytes, made once per attach: inverted Worley
 * noise at two scales (round cells, the small heaps a cloud's surface is
 * made of) over a little periodic value noise for the fine grain.
 */
export function noiseVolume(seed = 7): Uint8Array {
  const n = NOISE;
  const out = new Uint8Array(n * n * n);
  const worleys = [4, 9].map((cells, o) => {
    const r = sequence(seed + o * 101);
    const points = new Float32Array(cells * cells * cells * 3);
    for (let i = 0; i < points.length; i++) points[i] = r();
    return { cells, points };
  });
  const r = sequence(seed + 999);
  const grain = 16;
  const lattice = new Float32Array(grain * grain * grain);
  for (let i = 0; i < lattice.length; i++) lattice[i] = r();
  const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
  const wrap = (v: number, m: number) => ((v % m) + m) % m;
  const at = (a: number, b: number, c: number) =>
    lattice[
      wrap(a, grain) + grain * (wrap(b, grain) + grain * wrap(c, grain))
    ] ?? 0;
  for (let k = 0; k < n; k++) {
    for (let j = 0; j < n; j++) {
      for (let i = 0; i < n; i++) {
        let v = 0;
        for (const [w, { cells, points }] of worleys.entries()) {
          const fx = ((i + 0.5) / n) * cells;
          const fy = ((j + 0.5) / n) * cells;
          const fz = ((k + 0.5) / n) * cells;
          const cx = Math.floor(fx);
          const cy = Math.floor(fy);
          const cz = Math.floor(fz);
          let best = 9;
          for (let dz = -1; dz <= 1; dz++) {
            for (let dy = -1; dy <= 1; dy++) {
              for (let dx = -1; dx <= 1; dx++) {
                const ox = cx + dx;
                const oy = cy + dy;
                const oz = cz + dz;
                const cell =
                  (wrap(ox, cells) +
                    cells * (wrap(oy, cells) + cells * wrap(oz, cells))) *
                  3;
                const px = ox + (points[cell] ?? 0.5) - fx;
                const py = oy + (points[cell + 1] ?? 0.5) - fy;
                const pz = oz + (points[cell + 2] ?? 0.5) - fz;
                best = Math.min(best, px * px + py * py + pz * pz);
              }
            }
          }
          const cellular = 1 - Math.min(1, Math.sqrt(best));
          v += cellular * (w === 0 ? 0.58 : 0.3);
        }
        const fx = ((i + 0.5) / n) * grain;
        const fy = ((j + 0.5) / n) * grain;
        const fz = ((k + 0.5) / n) * grain;
        const x0 = Math.floor(fx);
        const y0 = Math.floor(fy);
        const z0 = Math.floor(fz);
        const tx = smooth(fx - x0);
        const ty = smooth(fy - y0);
        const tz = smooth(fz - z0);
        const value = lerp(
          lerp(
            lerp(at(x0, y0, z0), at(x0 + 1, y0, z0), tx),
            lerp(at(x0, y0 + 1, z0), at(x0 + 1, y0 + 1, z0), tx),
            ty
          ),
          lerp(
            lerp(at(x0, y0, z0 + 1), at(x0 + 1, y0, z0 + 1), tx),
            lerp(at(x0, y0 + 1, z0 + 1), at(x0 + 1, y0 + 1, z0 + 1), tx),
            ty
          ),
          tz
        );
        v += value * 0.12;
        out[i + n * (j + n * k)] = Math.round(
          Math.min(1, Math.max(0, v)) * 255
        );
      }
    }
  }
  return out;
}
