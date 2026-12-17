import type { ChamberEvent } from "./events";
import type { Frame } from "./frame";
import { sequence } from "./hash";

export type Vertex = { x: number; y: number };

/**
 * Where each event happens on the plate. Time runs with the beam, left to
 * right on a wide plate and top to bottom on a tall one: the earliest
 * projects first, undated ones last. The other axis comes from the slug.
 * Then the vertices are pushed apart until none crowds another, and held
 * inside the safe band, clear of the window's edge.
 */
export function placeVertices(
  events: readonly ChamberEvent[],
  frame: Frame
): Vertex[] {
  const n = events.length;
  if (n === 0) return [];
  const { x0, x1, y0, y1 } = frame.safe;
  const wide = frame.shape === "wide";
  const order = events
    .map((e) => e.index)
    .sort((a, b) => {
      const ya = events[a]?.year ?? 9999;
      const yb = events[b]?.year ?? 9999;
      return ya - yb || a - b;
    });
  const rank = new Array<number>(n).fill(0);
  order.forEach((index, r) => {
    rank[index] = r;
  });
  const pts: Vertex[] = events.map((e) => {
    const rand = sequence(e.seed ^ 0x5bd1e995);
    const t = n === 1 ? 0.42 : (rank[e.index] ?? 0) / (n - 1);
    const jitter = (rand() - 0.5) * (0.6 / n);
    const across = rand();
    // Alternate sides of the plate, so neighbours in time sit apart.
    const lane =
      (rank[e.index] ?? 0) % 2 === 0 ? across * 0.5 : 0.5 + across * 0.5;
    return wide
      ? { x: x0 + (x1 - x0) * clamp01(t + jitter), y: y0 + (y1 - y0) * lane }
      : { x: x0 + (x1 - x0) * lane, y: y1 - (y1 - y0) * clamp01(t + jitter) };
  });
  const area = (x1 - x0) * (y1 - y0);
  const gap = Math.min(wide ? 0.42 : 0.3, Math.sqrt(area / n) * 0.82);
  for (let round = 0; round < 120; round++) {
    let moved = false;
    for (let i = 0; i < n; i++) {
      for (let j = i + 1; j < n; j++) {
        const a = pts[i];
        const b = pts[j];
        if (!a || !b) continue;
        let dx = b.x - a.x;
        let dy = b.y - a.y;
        let d = Math.hypot(dx, dy);
        if (d >= gap) continue;
        if (d < 1e-6) {
          dx = Math.cos(i + j);
          dy = Math.sin(i + j);
          d = 1;
        }
        const push = (gap - Math.hypot(b.x - a.x, b.y - a.y)) / 2;
        a.x -= (dx / d) * push;
        a.y -= (dy / d) * push;
        b.x += (dx / d) * push;
        b.y += (dy / d) * push;
        moved = true;
      }
    }
    for (const p of pts) {
      p.x = Math.min(x1, Math.max(x0, p.x));
      p.y = Math.min(y1, Math.max(y0, p.y));
    }
    if (!moved) break;
  }
  return pts;
}

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
