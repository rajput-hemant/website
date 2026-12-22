/**
 * Drawing a reconstruction from a camera anywhere along the base: the
 * projection the server uses for the three fixed views and the page uses
 * while the reader slides the camera. No imports, so the page's script
 * carries only this.
 */

/** Camera distance from the middle of the liquid, chamber units. */
export const RECON_DISTANCE = 7;

/** How chamber units land in the drawing: an offset and a scale. */
export type Fit = { ox: number; oy: number; scale: number };

/** A track's points in the chamber, flat: x, y, z, x, y, z... */
export type TrackPoints = readonly number[];

/** One chamber point as the camera at `cx` sees it, in drawing units. */
export function viewPoint(
  fit: Fit,
  cx: number,
  x: number,
  y: number,
  z: number,
  out: [number, number] = [0, 0]
): [number, number] {
  const k = RECON_DISTANCE / Math.max(RECON_DISTANCE - z, 1e-3);
  out[0] = fit.ox + (cx + (x - cx) * k) * fit.scale;
  out[1] = fit.oy - y * k * fit.scale;
  return out;
}

const f1 = (n: number) => (Math.round(n * 10) / 10).toString();

/** A track as an SVG path from the camera at `cx`. */
export function viewPath(fit: Fit, cx: number, points: TrackPoints): string {
  const p: [number, number] = [0, 0];
  let d = "";
  for (let i = 0; i + 2 < points.length; i += 3) {
    viewPoint(
      fit,
      cx,
      points[i] ?? 0,
      points[i + 1] ?? 0,
      points[i + 2] ?? 0,
      p
    );
    d += `${i === 0 ? "M" : "L"}${f1(p[0])} ${f1(p[1])}`;
  }
  return d;
}

/**
 * Where a track's label sits: just past its last point, away from where
 * it started, and inside the frame.
 */
export function tipOf(
  fit: Fit,
  cx: number,
  points: TrackPoints,
  width: number,
  height: number,
  out: [number, number] = [0, 0]
): [number, number] {
  const n = Math.floor(points.length / 3);
  if (n === 0) return out;
  const start: [number, number] = [0, 0];
  viewPoint(fit, cx, points[0] ?? 0, points[1] ?? 0, points[2] ?? 0, start);
  const j = (n - 1) * 3;
  viewPoint(
    fit,
    cx,
    points[j] ?? 0,
    points[j + 1] ?? 0,
    points[j + 2] ?? 0,
    out
  );
  const dx = out[0] - start[0];
  const dy = out[1] - start[1];
  const len = Math.hypot(dx, dy) || 1;
  out[0] = Math.min(width - 20, Math.max(20, out[0] + (dx / len) * 24));
  out[1] = Math.min(height - 20, Math.max(20, out[1] + (dy / len) * 24));
  out[0] = Math.round(out[0] * 10) / 10;
  out[1] = Math.round(out[1] * 10) / 10;
  return out;
}
