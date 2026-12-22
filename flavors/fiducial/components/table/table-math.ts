/**
 * The scanning table's geometry, pure so it can be tested: where the plate
 * lies in the viewport (CSS px, before the stage's transform), what the
 * reticle at the viewport's centre reads, and which vertex it sits on.
 */
export type TableBox = {
  /** The viewport's size. */
  vw: number;
  vh: number;
  /** The plate's layout box inside it, untransformed. */
  l: number;
  t: number;
  w: number;
  h: number;
};

export type StageTransform = { x: number; y: number; scale: number };

/** The plate fraction (0..1 across and down) under a viewport point. */
export function plateAt(
  b: TableBox,
  t: StageTransform,
  px: number,
  py: number
): [number, number] {
  const s = t.scale || 1;
  return [(px - b.l - t.x) / (b.w * s), (py - b.t - t.y) / (b.h * s)];
}

const pad4 = (n: number) => {
  const v = Math.max(0, Math.min(9999.9, n));
  return v.toFixed(1).padStart(6, "0");
};

/** The reticle's reading in plate units, as the table's digitiser prints it. */
export function plateFigures(
  b: TableBox,
  t: StageTransform,
  width: number,
  height: number
): { u: number; v: number; coords: string } {
  const [u, v] = plateAt(b, t, b.vw / 2, b.vh / 2);
  return { u, v, coords: `${pad4(u * width)} Y ${pad4(v * height)}` };
}

/**
 * The event whose vertex is nearest the reticle, within `radius` CSS px on
 * screen, or -1.
 */
export function nearestEvent(
  events: readonly { index: number; vu: number; vv: number }[],
  b: TableBox,
  t: StageTransform,
  radius: number
): number {
  const s = t.scale || 1;
  const cx = b.vw / 2;
  const cy = b.vh / 2;
  let best = -1;
  let bestD = radius;
  for (const e of events) {
    const x = b.l + t.x + e.vu * b.w * s;
    const y = b.t + t.y + e.vv * b.h * s;
    const d = Math.hypot(x - cx, y - cy);
    if (d <= bestD) {
      bestD = d;
      best = e.index;
    }
  }
  return best;
}
