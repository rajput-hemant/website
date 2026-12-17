import {
  ARM_ROOT_Y,
  CARD,
  centerOf,
  FRAMES,
  hull,
  outlinePoints,
  PARTS,
  PEN,
  PIVOTS,
  project,
  SOLIDS,
  type Frame,
  type Material,
  type PartLetter,
  type Shape,
  type Solid,
  type Vec3,
} from "./instrument";

type P2 = [number, number];

export type EngravedSolid = {
  /** The silhouette, closed. */
  d: string;
  /** A turned solid's top ring, or a box's top face, as a hairline detail. */
  detail: string | null;
  material: Material;
  kind: Solid["kind"];
};

export type Label = {
  letter: PartLetter;
  /** The part's anchor, in drawing units. */
  ax: number;
  ay: number;
  /** The circle's centre, in drawing units. */
  x: number;
  y: number;
  /** Fractions of the drawing, for CSS. */
  u: number;
  v: number;
  /** The leader, from the anchor to the circle's edge. */
  leader: [P2, P2];
};

export type Engraving = {
  shape: Shape;
  width: number;
  height: number;
  solids: EngravedSolid[];
  /** The pen's two arms and its point, at rest. */
  arms: string;
  pen: string;
  /** Card units (the figure's 100 = its reach) to drawing units: an SVG matrix. */
  card: string;
  /** The card's outline in drawing units. */
  cardOutline: string;
  labels: Label[];
};

const f1 = (n: number) => (Math.round(n * 10) / 10).toString();

const pathOf = (pts: readonly P2[]) =>
  pts.length ? `M${pts.map(([x, y]) => `${f1(x)} ${f1(y)}`).join("L")}Z` : "";

function ring(frame: Frame, c: Vec3, r: number, segments = 28): P2[] {
  const out: P2[] = [];
  const p = [0, 0, 0];
  for (let i = 0; i < segments; i++) {
    const a = (i / segments) * Math.PI * 2;
    project(frame, [c[0] + Math.cos(a) * r, c[1], c[2] + Math.sin(a) * r], p);
    out.push([p[0] ?? 0, p[1] ?? 0]);
  }
  return out;
}

function engraveSolid(frame: Frame, s: Solid): EngravedSolid {
  const p = [0, 0, 0];
  const pts: P2[] = outlinePoints(s).map((q) => {
    project(frame, q, p);
    return [p[0] ?? 0, p[1] ?? 0];
  });
  let detail: string | null = null;
  if (s.kind === "turned") {
    const top: Vec3 = [s.base[0], s.base[1] + s.height, s.base[2]];
    // Seen from above, the top ring shows; a thin rod's ring is noise.
    if (s.rTop > 0.025 && frame.eye[1] > top[1]) {
      detail = pathOf(ring(frame, top, s.rTop));
    }
  } else {
    const [cx, cy, cz] = s.center;
    const [w, h, d] = s.size;
    const y = cy + h / 2;
    const face: Vec3[] = [
      [cx - w / 2, y, cz - d / 2],
      [cx + w / 2, y, cz - d / 2],
      [cx + w / 2, y, cz + d / 2],
      [cx - w / 2, y, cz + d / 2],
    ];
    detail = pathOf(
      face.map((q) => {
        project(frame, q, p);
        return [p[0] ?? 0, p[1] ?? 0];
      })
    );
  }
  return {
    d: pathOf(hull(pts)),
    detail,
    material: s.material,
    kind: s.kind,
  };
}

/** Under the table (0), the table's slab and apron (1), on the table (2). */
function layerOf(s: Solid): number {
  if (s.rig === "table" && s.kind === "box") return 1;
  const top =
    s.kind === "box" ? s.center[1] + s.size[1] / 2 : s.base[1] + s.height;
  return top <= -0.02 ? 0 : 2;
}

/** The depth of a solid's centre from the frame's camera. */
function depthOf(frame: Frame, s: Solid): number {
  return project(frame, centerOf(s))[2] ?? 0;
}

/* ----------------------------------------------------------------------- */

export type Anchor = {
  letter: PartLetter;
  x: number;
  y: number;
  /** The direction its letter would rather sit in, radians (y down). */
  prefer: number;
};

const DIRECTIONS = 16;

/**
 * Sets each lettered circle clear of its own part, as near the way it
 * prefers as it can: inside the drawing
 * with a margin, clear of every other circle and every anchor, and nearer
 * its own anchor than any other, so a letter never reads as another part's.
 * Tries a ring of 16 directions at the natural gap, then wider gaps.
 */
export function placeLabels(
  anchors: readonly Anchor[],
  width: number,
  height: number,
  diameter: number
): Label[] {
  const r = diameter / 2;
  const pad = diameter * 0.18;
  const margin = diameter * 0.35;
  const placed: Label[] = [];

  const fits = (a: Anchor, x: number, y: number) => {
    if (x - r < margin || x + r > width - margin) return false;
    if (y - r < margin || y + r > height - margin) return false;
    for (const l of placed) {
      if (Math.hypot(l.x - x, l.y - y) < diameter + pad) return false;
    }
    const own = Math.hypot(a.x - x, a.y - y);
    for (const other of anchors) {
      if (other === a) continue;
      const d = Math.hypot(other.x - x, other.y - y);
      if (d < r + pad) return false;
      if (d <= own * 1.15) return false;
    }
    return true;
  };

  for (const a of anchors) {
    const away = a.prefer;
    let best: P2 | null = null;
    for (const gap of [1.1, 1.6, 2.2, 3]) {
      const dist = r + gap * diameter * 0.5;
      const candidates: { angle: number; cost: number }[] = [];
      for (let i = 0; i < DIRECTIONS; i++) {
        const angle = (i / DIRECTIONS) * Math.PI * 2;
        let turn = Math.abs(angle - away) % (Math.PI * 2);
        if (turn > Math.PI) turn = Math.PI * 2 - turn;
        candidates.push({ angle, cost: turn });
      }
      candidates.sort((p, q) => p.cost - q.cost);
      for (const c of candidates) {
        const x = a.x + Math.cos(c.angle) * dist;
        const y = a.y + Math.sin(c.angle) * dist;
        if (fits(a, x, y)) {
          best = [x, y];
          break;
        }
      }
      if (best) break;
    }
    // Nothing fits (a tiny drawing): sit above the anchor, clamped inside.
    const [x, y] = best ?? [
      Math.min(width - margin - r, Math.max(margin + r, a.x)),
      Math.min(height - margin - r, Math.max(margin + r, a.y - diameter * 1.2)),
    ];
    const len = Math.hypot(x - a.x, y - a.y) || 1;
    const ex = x - ((x - a.x) / len) * r;
    const ey = y - ((y - a.y) / len) * r;
    placed.push({
      letter: a.letter,
      ax: a.x,
      ay: a.y,
      x,
      y,
      u: x / width,
      v: y / height,
      leader: [
        [
          a.x + ((x - a.x) / len) * diameter * 0.12,
          a.y + ((y - a.y) / len) * diameter * 0.12,
        ],
        [ex, ey],
      ],
    });
  }
  return placed;
}

/* ----------------------------------------------------------------------- */

const cache = new Map<Shape, Engraving>();

/**
 * The instrument at rest as a line engraving in one frame: every solid's
 * silhouette in painter's order (far first), the arms and pen on top, the
 * card's mapping for the figure, and the lettered parts.
 */
export function engrave(shape: Shape): Engraving {
  const cached = cache.get(shape);
  if (cached) return cached;
  const frame = FRAMES[shape];
  // Three layers, each far first: what hangs under the table, the table
  // itself, and what stands on it. The camera is always above the top, so
  // nothing under it can come in front of it.
  const ordered = [...SOLIDS]
    .map((s) => ({ s, depth: depthOf(frame, s), layer: layerOf(s) }))
    .sort((a, b) => a.layer - b.layer || b.depth - a.depth);
  const solids = ordered.map(({ s }) => engraveSolid(frame, s));

  const p = [0, 0, 0];
  const at = (q: Vec3): P2 => {
    project(frame, q, p);
    return [p[0] ?? 0, p[1] ?? 0];
  };
  const block = at([CARD.center[0], PEN.block, CARD.center[2]]);
  const rootA = at([PIVOTS.a[0], ARM_ROOT_Y, PIVOTS.a[2]]);
  const rootB = at([PIVOTS.b[0], ARM_ROOT_Y, PIVOTS.b[2]]);
  const tip = at([CARD.center[0], PEN.tip, CARD.center[2]]);
  const arms = `M${f1(rootA[0])} ${f1(rootA[1])}L${f1(block[0])} ${f1(block[1])}L${f1(rootB[0])} ${f1(rootB[1])}`;
  const pen = `M${f1(block[0])} ${f1(block[1])}L${f1(tip[0])} ${f1(tip[1])}`;

  // The figure's units (its reach is 100) onto the card, as an affine map
  // fitted at the card's centre: the card is small beside its distance.
  const c = at(CARD.center);
  const k = CARD.figure / 100;
  const px = at([CARD.center[0] + 100 * k, CARD.center[1], CARD.center[2]]);
  const nx = at([CARD.center[0] - 100 * k, CARD.center[1], CARD.center[2]]);
  const pz = at([CARD.center[0], CARD.center[1], CARD.center[2] + 100 * k]);
  const nz = at([CARD.center[0], CARD.center[1], CARD.center[2] - 100 * k]);
  const a = (px[0] - nx[0]) / 200;
  const b = (px[1] - nx[1]) / 200;
  // SVG y runs down the page, which is towards the viewer on the card.
  const cc = (pz[0] - nz[0]) / 200;
  const d = (pz[1] - nz[1]) / 200;
  const card = `matrix(${a.toFixed(4)} ${b.toFixed(4)} ${cc.toFixed(4)} ${d.toFixed(4)} ${f1(c[0])} ${f1(c[1])})`;
  const h = CARD.half;
  const cardOutline = pathOf([
    at([CARD.center[0] - h, CARD.center[1], CARD.center[2] - h]),
    at([CARD.center[0] + h, CARD.center[1], CARD.center[2] - h]),
    at([CARD.center[0] + h, CARD.center[1], CARD.center[2] + h]),
    at([CARD.center[0] - h, CARD.center[1], CARD.center[2] + h]),
  ]);

  const anchors: Anchor[] = PARTS.map((part) => {
    const [x, y] = at(part.anchor);
    return { letter: part.letter, x, y, prefer: part.prefer };
  });
  const labels = placeLabels(anchors, frame.width, frame.height, frame.label);

  const out: Engraving = {
    shape,
    width: frame.width,
    height: frame.height,
    solids,
    arms,
    pen,
    card,
    cardOutline,
    labels,
  };
  cache.set(shape, out);
  return out;
}
