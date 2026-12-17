/**
 * Douglas-Peucker over xy pairs: the indices of the points that bend the
 * line by more than `tolerance`. Iterative, so a long figure never
 * overflows the stack.
 */
export function simplifyIndices(xy: Float32Array, tolerance: number): number[] {
  const n = Math.floor(xy.length / 2);
  if (n < 3) return Array.from({ length: n }, (_, i) => i);
  const keep = new Uint8Array(n);
  keep[0] = 1;
  keep[n - 1] = 1;
  const stack: number[] = [0, n - 1];
  const tol2 = tolerance * tolerance;
  while (stack.length >= 2) {
    const b = stack.pop() ?? 0;
    const a = stack.pop() ?? 0;
    const ax = xy[a * 2] ?? 0;
    const ay = xy[a * 2 + 1] ?? 0;
    const dx = (xy[b * 2] ?? 0) - ax;
    const dy = (xy[b * 2 + 1] ?? 0) - ay;
    const len2 = dx * dx + dy * dy;
    let worst = -1;
    let worstD = tol2;
    for (let i = a + 1; i < b; i++) {
      const px = (xy[i * 2] ?? 0) - ax;
      const py = (xy[i * 2 + 1] ?? 0) - ay;
      let d2: number;
      if (len2 < 1e-12) d2 = px * px + py * py;
      else {
        const c = px * dy - py * dx;
        d2 = (c * c) / len2;
      }
      if (d2 > worstD) {
        worstD = d2;
        worst = i;
      }
    }
    if (worst >= 0) {
      keep[worst] = 1;
      stack.push(a, worst, worst, b);
    }
  }
  const out: number[] = [];
  for (let i = 0; i < n; i++) if (keep[i]) out.push(i);
  return out;
}

/**
 * The figure as an SVG path in plate units: the unit disc scaled by
 * `scale`, y turned to run down the page, simplified to `tolerance` plate
 * units, written as one move and relative lines rounded to a tenth (the
 * deltas are taken between rounded points, so no error adds up).
 */
export function figurePath(
  xy: Float32Array,
  scale = 100,
  tolerance = 0.32
): string {
  const kept = simplifyIndices(xy, tolerance / scale);
  if (kept.length === 0) return "";
  let d = "";
  let lx = 0;
  let ly = 0;
  kept.forEach((i, k) => {
    const x = Math.round((xy[i * 2] ?? 0) * scale * 10);
    const y = Math.round(-(xy[i * 2 + 1] ?? 0) * scale * 10);
    if (k === 0) d += `M${x / 10} ${y / 10}l`;
    else {
      const dx = (x - lx) / 10;
      const dy = (y - ly) / 10;
      const sx = dx < 0 ? String(dx) : ` ${dx}`;
      const sy = dy < 0 ? String(dy) : ` ${dy}`;
      d += k === 1 ? `${String(dx)}${sy}` : `${sx}${sy}`;
    }
    lx = x;
    ly = y;
  });
  return kept.length === 1 ? d.slice(0, -1) : d;
}
