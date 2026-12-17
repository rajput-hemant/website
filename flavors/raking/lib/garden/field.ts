/**
 * The raking pattern as a distance field. Every stone is an ellipse on the
 * gravel; their distances blend with a smooth minimum, so the rings around
 * a group flow into one outline the way a raker walks them. Inside the
 * band the crests follow that outline; outside it they run straight,
 * parallel to the veranda. The scene's shader (GARDEN_FIELD_GLSL) computes
 * exactly this, so the poster's lines lie on the live scene's crests.
 */

/** Spacing of the rake's tines, metres. */
export const PITCH = 0.068;
/** Rings raked around each group. */
export const RINGS = 4;
/** Packed gravel between a stone and its first trough. */
export const COLLAR = 0.045;
/** How far apart two groups' rings start to merge. */
export const BLEND = 0.24;
/** The outer edge of the ring band. */
export const BAND = COLLAR + RINGS * PITCH;

export type Footprint = {
  x: number;
  z: number;
  rx: number;
  rz: number;
  angle: number;
};

/** Distance from (x, z) to an ellipse's edge (negative inside), close to exact. */
export function ellipseDistance(s: Footprint, x: number, z: number): number {
  const dx = x - s.x;
  const dz = z - s.z;
  const c = Math.cos(s.angle);
  const sn = Math.sin(s.angle);
  const lx = c * dx + sn * dz;
  const lz = -sn * dx + c * dz;
  const k0 = Math.hypot(lx / s.rx, lz / s.rz);
  const k1 = Math.hypot(lx / (s.rx * s.rx), lz / (s.rz * s.rz));
  if (k1 < 1e-6) return -Math.min(s.rx, s.rz);
  return (k0 * (k0 - 1)) / k1;
}

/** Polynomial smooth minimum. */
export function smoothMin(a: number, b: number, k = BLEND): number {
  const h = Math.max(k - Math.abs(a - b), 0) / k;
  return Math.min(a, b) - h * h * k * 0.25;
}

/** The blended distance from (x, z) to the nearest group of stones. */
export function fieldDistance(
  stones: readonly Footprint[],
  x: number,
  z: number
): number {
  let d = 1e3;
  for (const s of stones) d = smoothMin(d, ellipseDistance(s, x, z));
  return d;
}

/** Ring phase: crests at integers and a half (0.5, 1.5, ...) inside the band. */
export const ringPhase = (d: number) => (d - COLLAR) / PITCH;

/** The crest distances, innermost first. */
export const ringCrests = (): number[] =>
  Array.from({ length: RINGS }, (_, i) => COLLAR + (i + 0.5) * PITCH);

/** True where the straight rows hold rather than the rings. */
export const outsideBand = (d: number) => ringPhase(d) > RINGS;

/**
 * The height of the raked surface, 0 (trough) to 1 (crest), undisturbed.
 * Straight crests sit on z = k * PITCH.
 */
export function rakedHeight(
  stones: readonly Footprint[],
  x: number,
  z: number
): number {
  const d = fieldDistance(stones, x, z);
  const p = ringPhase(d);
  if (p < 0) return 0.35;
  const ring = 0.5 + 0.5 * Math.cos(2 * Math.PI * (p - 0.5));
  const row = 0.5 + 0.5 * Math.cos((2 * Math.PI * z) / PITCH);
  const w = smoothstep(RINGS - 0.15, RINGS + 0.15, p);
  return ring + (row - ring) * w;
}

export function smoothstep(a: number, b: number, v: number): number {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
}

/** The most stones a garden sets; the shader's uniform arrays are this long. */
export const MAX_STONES = 24;

/**
 * GLSL for the same field. `uA[i]` is (x, z, rx, rz), `uB[i]` is
 * (cos angle, sin angle, height, active).
 */
export const GARDEN_FIELD_GLSL = /* glsl */ `
#define MAX_STONES ${MAX_STONES}
#define PITCH ${PITCH.toFixed(5)}
#define RINGS ${RINGS.toFixed(1)}
#define COLLAR ${COLLAR.toFixed(5)}
#define BLEND ${BLEND.toFixed(5)}
#define BAND ${BAND.toFixed(5)}
uniform vec4 uA[MAX_STONES];
uniform vec4 uB[MAX_STONES];
uniform int uCount;

float ellipseDistance(int i, vec2 p) {
  vec4 a = uA[i];
  vec4 b = uB[i];
  vec2 d = p - a.xy;
  vec2 l = vec2(b.x * d.x + b.y * d.y, -b.y * d.x + b.x * d.y);
  float k0 = length(l / a.zw);
  float k1 = length(l / (a.zw * a.zw));
  return k1 < 1e-6 ? -min(a.z, a.w) : k0 * (k0 - 1.0) / k1;
}

float smoothMin(float a, float b) {
  float h = max(BLEND - abs(a - b), 0.0) / BLEND;
  return min(a, b) - h * h * BLEND * 0.25;
}

float fieldDistance(vec2 p) {
  float d = 1e3;
  for (int i = 0; i < MAX_STONES; i++) {
    if (i >= uCount) break;
    // A stone this far off only matters beyond the band, where the rows
    // run straight whatever the exact distance: a bound is enough.
    vec4 a = uA[i];
    float bound = length(p - a.xy) - max(a.z, a.w);
    if (bound > BAND + BLEND) {
      d = min(d, bound);
      continue;
    }
    d = smoothMin(d, ellipseDistance(i, p));
  }
  return d;
}
`;
