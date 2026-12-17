/**
 * The visitor's own raking, as a small map over the gravel. Each texel
 * holds how freshly it was raked (0..1), the stroke's direction (x, z) and
 * the texel's signed offset across the stroke, in metres. Offsets are
 * linear across a stroke, so a filtered texture read still gives exact
 * crest lines that follow a curving stroke. The map then settles: the
 * freshness decays on a slow exponential and the gravel returns to the
 * garden's own pattern. Plain numbers, no allocations after creation.
 */
export type RakeRect = { x0: number; z0: number; x1: number; z1: number };

/** Half the rake's width, metres: a rake of nine tines. */
export const RAKE_HALF = 0.17;
/** Seconds for fresh raking to settle to about a third. */
export const SETTLE_SECONDS = 4;
/** Below this freshness everywhere, the map is clear and the clock may sleep. */
export const REST = 0.006;

export type RakeField = {
  readonly width: number;
  readonly height: number;
  readonly rect: RakeRect;
  /** RGBA float texels: freshness, dir x, dir z, offset. */
  readonly data: Float32Array;
  /** Rakes from (x0, z0) to (x1, z1); `bite` 0..1. Returns whether anything changed. */
  stroke(x0: number, z0: number, x1: number, z1: number, bite: number): boolean;
  /** Settles by `dt` seconds; returns whether any raking is still fresh. */
  settle(dt: number): boolean;
  /** The freshest texel. */
  peak(): number;
  clear(): void;
};

export function createRakeField(
  rect: RakeRect,
  width = 256,
  height = 192,
  /** Where raking is refused (inside a stone): distance below 0. */
  blocked: (x: number, z: number) => boolean = () => false
): RakeField {
  const data = new Float32Array(width * height * 4);
  const sx = width / (rect.x1 - rect.x0);
  const sz = height / (rect.z1 - rect.z0);
  let peak = 0;

  function stamp(
    cx: number,
    cz: number,
    dx: number,
    dz: number,
    bite: number
  ): boolean {
    // Normal to the stroke, pointing left of travel.
    const nx = -dz;
    const nz = dx;
    const i0 = Math.max(0, Math.floor((cx - RAKE_HALF - rect.x0) * sx));
    const i1 = Math.min(width - 1, Math.ceil((cx + RAKE_HALF - rect.x0) * sx));
    const j0 = Math.max(0, Math.floor((cz - RAKE_HALF - rect.z0) * sz));
    const j1 = Math.min(height - 1, Math.ceil((cz + RAKE_HALF - rect.z0) * sz));
    let changed = false;
    for (let j = j0; j <= j1; j++) {
      const z = rect.z0 + (j + 0.5) / sz;
      for (let i = i0; i <= i1; i++) {
        const x = rect.x0 + (i + 0.5) / sx;
        const ox = x - cx;
        const oz = z - cz;
        const r = Math.hypot(ox, oz) / RAKE_HALF;
        if (r >= 1 || blocked(x, z)) continue;
        const w = (1 - r * r) * (1 - r * r) * bite;
        const k = (j * width + i) * 4;
        const old = data[k] ?? 0;
        const fresh = old + (1 - old) * w;
        // The newest stroke owns the texel once it is the stronger mark.
        if (w >= old * 0.6) {
          data[k + 1] = dx;
          data[k + 2] = dz;
          data[k + 3] = ox * nx + oz * nz;
        }
        data[k] = fresh;
        if (fresh > peak) peak = fresh;
        changed = true;
      }
    }
    return changed;
  }

  return {
    width,
    height,
    rect,
    data,
    stroke(x0, z0, x1, z1, bite) {
      const len = Math.hypot(x1 - x0, z1 - z0);
      if (len < 1e-4) return false;
      const dx = (x1 - x0) / len;
      const dz = (z1 - z0) / len;
      const step = RAKE_HALF * 0.25;
      const n = Math.max(1, Math.ceil(len / step));
      let changed = false;
      for (let s = 1; s <= n; s++) {
        const t = s / n;
        if (stamp(x0 + (x1 - x0) * t, z0 + (z1 - z0) * t, dx, dz, bite)) {
          changed = true;
        }
      }
      return changed;
    },
    settle(dt) {
      if (peak < REST) return false;
      const keep = Math.exp(-dt / SETTLE_SECONDS);
      let top = 0;
      for (let k = 0; k < data.length; k += 4) {
        const v = (data[k] ?? 0) * keep;
        data[k] = v;
        if (v > top) top = v;
      }
      peak = top;
      if (peak < REST) {
        data.fill(0);
        peak = 0;
        return false;
      }
      return true;
    },
    peak: () => peak,
    clear() {
      data.fill(0);
      peak = 0;
    },
  };
}
