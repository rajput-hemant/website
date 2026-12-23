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
 * The point of a track furthest from where it starts: its end, or for a
 * spiral its outermost turn, so a label never sits inside its own curl.
 * Returns the index of the point (not the float offset).
 */
export function farthestPoint(points: TrackPoints): number {
  const n = Math.floor(points.length / 3);
  const x0 = points[0] ?? 0;
  const y0 = points[1] ?? 0;
  let best = Math.max(0, n - 1);
  let bestD = -1;
  for (let i = 0; i < n; i++) {
    const d = Math.hypot(
      (points[i * 3] ?? 0) - x0,
      (points[i * 3 + 1] ?? 0) - y0
    );
    // Ties and near ties go to the later point: the track's own end.
    if (d >= bestD * 0.98) {
      bestD = Math.max(d, bestD);
      best = i;
    }
  }
  return best;
}

/**
 * Where a track's label sits: just past its furthest point, away from
 * where it started, and inside the frame.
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
  const j = farthestPoint(points) * 3;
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

/**
 * Pushes track labels apart so no two print over each other: `tips` holds
 * x, y pairs and is moved in place, never further than the frame. Pairs
 * nearer than `gap` part up and down first (two tracks that end side by
 * side keep their labels off both lines), and along the line between them
 * only when the frame's edge holds them, over a few rounds. Allocates
 * nothing.
 */
export function spreadTips(
  tips: number[] | Float32Array,
  gap: number,
  width: number,
  height: number,
  rounds = 12
): void {
  const n = Math.floor(tips.length / 2);
  const m = 20;
  for (let r = 0; r < rounds; r++) {
    let moved = false;
    for (let i = 0; i < n; i++) {
      for (let j = i + 1; j < n; j++) {
        const ax = tips[i * 2] ?? 0;
        const ay = tips[i * 2 + 1] ?? 0;
        const bx = tips[j * 2] ?? 0;
        const by = tips[j * 2 + 1] ?? 0;
        let dx = bx - ax;
        let dy = by - ay;
        let d = Math.hypot(dx, dy);
        if (d >= gap) continue;
        if (d < 1e-6) {
          dx = 0;
          dy = 1;
          d = 1;
        }
        // First part them up and down: a label pushed along the line
        // between two tips that end side by side lands back on its own
        // track. Only when the frame stops that do they part along it.
        const vertical = r < Math.ceil(rounds / 2);
        const push = vertical
          ? (Math.sqrt(Math.max(0, gap * gap - dx * dx)) - Math.abs(dy)) / 2 +
            0.5
          : (gap - Math.hypot(bx - ax, by - ay)) / 2 + 0.5;
        const ux = vertical ? 0 : dx / d;
        const uy = vertical ? (dy < 0 ? -1 : 1) : dy / d;
        tips[i * 2] = Math.min(width - m, Math.max(m, ax - ux * push));
        tips[i * 2 + 1] = Math.min(height - m, Math.max(m, ay - uy * push));
        tips[j * 2] = Math.min(width - m, Math.max(m, bx + ux * push));
        tips[j * 2 + 1] = Math.min(height - m, Math.max(m, by + uy * push));
        moved = true;
      }
    }
    if (!moved) break;
  }
  for (let i = 0; i < tips.length; i++)
    tips[i] = Math.round((tips[i] ?? 0) * 10) / 10;
}

/** How far apart two track labels must sit, in drawing units. */
export const TIP_GAP = 46;

/** A leader from a track's end to its label, when the label had to move off it. */
export function leaderPath(
  end: readonly [number, number],
  tip: readonly [number, number]
): string {
  const dx = tip[0] - end[0];
  const dy = tip[1] - end[1];
  const d = Math.hypot(dx, dy);
  if (d < 40) return "";
  // Stops short of the label's figure.
  const k = (d - 15) / d;
  return `M${f1(end[0] + (dx / d) * 6)} ${f1(end[1] + (dy / d) * 6)}L${f1(end[0] + dx * k)} ${f1(end[1] + dy * k)}`;
}
