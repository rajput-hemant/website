import type { Section } from "./profile";

/** The lump of clay every pot is thrown from, in mm. */
export const LUMP = { radius: 64, height: 56 };

/**
 * Where a section point starts, on the lump: the outside wall wraps the
 * mound from its base up towards the top, the lip and the inside gather at
 * the top, where the thumb opens it. Normals are the mound's own.
 */
export function lumpPoint(section: Section, i: number) {
  const { points, lip, inside } = section;
  const p = points[i];
  const start = points[4]?.s ?? 0;
  const lipS = points[lip]?.s ?? 0.5;
  const inS = points[inside]?.s ?? 0.6;
  const { radius: R, height: H } = LUMP;
  if (!p) return { r: 0, y: 0, nr: 0, ny: 1 };
  if (i < 4) {
    const foot = section.foot || 1;
    return {
      r: R * 0.92 * Math.min(1, p.r / foot),
      y: p.y * 0.2,
      nr: 0,
      ny: -1,
    };
  }
  let theta: number;
  let dimple = 0;
  if (p.s < lipS) theta = ((p.s - start) / Math.max(1e-6, lipS - start)) * 1.25;
  else if (p.s < inS)
    theta = 1.25 + ((p.s - lipS) / Math.max(1e-6, inS - lipS)) * 0.18;
  else {
    const v = (p.s - inS) / Math.max(1e-6, 1 - inS);
    theta = 1.43 + v * (Math.PI / 2 - 1.43);
    dimple = Math.sin(v * Math.PI * 0.5) * 7;
  }
  const c = Math.cos(theta);
  const s = Math.sin(theta);
  const nr = c / R;
  const ny = s / H;
  const len = Math.hypot(nr, ny) || 1;
  return {
    r: Math.max(0, R * c),
    y: H * s - dimple,
    nr: nr / len,
    ny: ny / len,
  };
}

export type LatheBuffers = {
  /** The thrown pot's positions in mm (x = r sin phi, z = r cos phi). */
  position: Float32Array;
  /** Per vertex: thrown r, y and the section's normal. */
  target: Float32Array;
  /** Per vertex: the same on the lump. */
  lump: Float32Array;
  /** Per vertex: arc length, glaze thickness, curvature, inside flag. */
  glaze: Float32Array;
  /** Per vertex: the angle round the pot. */
  phi: Float32Array;
  index: Uint16Array | Uint32Array;
  vertices: number;
};

/**
 * Spins `section` into flat arrays once, `segments` round. The scene wraps
 * them in a BufferGeometry; the throw itself is a uniform, so nothing here
 * runs again for that pot.
 */
export function latheBuffers(section: Section, segments: number): LatheBuffers {
  const { points } = section;
  const rows = points.length;
  const cols = segments + 1;
  const vertices = rows * cols;
  const position = new Float32Array(vertices * 3);
  const target = new Float32Array(vertices * 4);
  const lump = new Float32Array(vertices * 4);
  const glaze = new Float32Array(vertices * 4);
  const phi = new Float32Array(vertices);
  const lumps = points.map((_, i) => lumpPoint(section, i));
  for (let j = 0; j < cols; j++) {
    const a = (j / segments) * Math.PI * 2;
    const sin = Math.sin(a);
    const cos = Math.cos(a);
    for (let i = 0; i < rows; i++) {
      const p = points[i];
      const l = lumps[i];
      if (!p || !l) continue;
      const v = j * rows + i;
      position[v * 3] = p.r * sin;
      position[v * 3 + 1] = p.y;
      position[v * 3 + 2] = p.r * cos;
      target.set([p.r, p.y, p.nr, p.ny], v * 4);
      lump.set([l.r, l.y, l.nr, l.ny], v * 4);
      glaze.set([p.s, p.thick, p.bend, p.inner], v * 4);
      phi[v] = a;
    }
  }
  const quads = (rows - 1) * segments;
  const index =
    vertices > 65535 ? new Uint32Array(quads * 6) : new Uint16Array(quads * 6);
  let k = 0;
  for (let j = 0; j < segments; j++) {
    for (let i = 0; i < rows - 1; i++) {
      const a = j * rows + i;
      const b = (j + 1) * rows + i;
      // Counter-clockwise seen from outside (the normal side).
      index[k++] = a;
      index[k++] = b;
      index[k++] = a + 1;
      index[k++] = b;
      index[k++] = b + 1;
      index[k++] = a + 1;
    }
  }
  return { position, target, lump, glaze, phi, index, vertices };
}
