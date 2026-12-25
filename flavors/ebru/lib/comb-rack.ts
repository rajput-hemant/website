/**
 * The resume's comb rack: one comb for each group of skills, a tine for
 * each skill, drawn through a trial strip of upright stripes (the shelf's
 * pots in turn). The strip is a `W` by `H` box; the comb is drawn left to
 * right, its tines running along lines of constant height.
 *
 * A tine carries the ink it meets along with it, the nearer the more, up
 * to `reach` (`z * exp(-d / lambda)` from the nearest tine, as the book's
 * marbling rakes do): a point of stripe at x0 the comb has passed ends at
 * `x0 + min(combX - x0, z * f(y))`. That map never decreases in x0, so the
 * stripes never cross: each is pulled into a row of points, one a tine.
 */
export const STRIP_W = 600;
export const STRIP_H = 132;
/** The stripes, a stripe this wide, and a few more off the left for the pull. */
export const STRIPE = 24;
const LEFT_STRIPES = 4;
/** How far a tine carries ink at most, in strip units. */
export const REACH = 72;

export type CombShape = {
  /** Tine heights, top to bottom, in strip units. */
  tines: number[];
  /** The fall off from a tine, in strip units. */
  lambda: number;
};

/** A comb of `n` tines spread evenly down the strip (one at least). */
export function combOf(n: number): CombShape {
  const count = Math.max(1, Math.round(n));
  const pitch = STRIP_H / count;
  return {
    tines: Array.from({ length: count }, (_, i) => (i + 0.5) * pitch),
    lambda: Math.max(2.5, pitch * 0.32),
  };
}

/** How strongly the comb carries ink at height y: 1 on a tine's line. */
export function carry(comb: CombShape, y: number): number {
  const { tines, lambda } = comb;
  const n = tines.length;
  const pitch = STRIP_H / n;
  const near = Math.min(n - 1, Math.max(0, Math.floor(y / pitch)));
  let best = 0;
  for (let i = Math.max(0, near - 1); i <= Math.min(n - 1, near + 1); i++) {
    const d = Math.abs(y - (tines[i] ?? 0));
    best = Math.max(best, Math.exp(-d / lambda));
  }
  return best;
}

/** Where a point of stripe first at x0 lies once the comb reached combX. */
export function combed(x0: number, combX: number, pull: number): number {
  return x0 + Math.min(Math.max(combX - x0, 0), pull);
}

/**
 * The comb's x for a draw 0 (waiting at the strip's left edge) to 1 (its
 * tines at the right edge), so it travels with the range's thumb. The ink
 * it carries the last stretch is gathered at the edge, as a comb drawn to
 * a tray's wall gathers it.
 */
export const combAt = (draw: number) =>
  -8 + Math.min(1, Math.max(0, draw)) * (STRIP_W + 16);

/** The draw (0 to 1) for a comb at x, the inverse of `combAt`. */
export const drawFor = (x: number) =>
  Math.min(1, Math.max(0, (x + 8) / (STRIP_W + 16)));

/** Rows the stripes' edges are traced at: a few to every gap between tines. */
export const rowsFor = (comb: CombShape) =>
  Math.min(200, Math.max(48, comb.tines.length * 8));

/** The stripes' left edges, first stripe first (index from `stripeIndex`). */
export function stripeEdges(): number[] {
  const count = Math.ceil(STRIP_W / STRIPE) + LEFT_STRIPES;
  return Array.from({ length: count }, (_, k) => (k - LEFT_STRIPES) * STRIPE);
}

/**
 * Which pot a stripe takes, or -1 for a stripe of bare paper: pots and
 * paper in turn, the pots in shelf order (the off-strip ones included).
 */
export function stripeInk(k: number, pots: number): number {
  const at = k - LEFT_STRIPES;
  if (at % 2 !== 0) return -1;
  const n = Math.max(1, pots);
  return (((at / 2) % n) + n) % n;
}

/**
 * Each stripe as a path from its left edge to past the strip's right side;
 * drawn in order, each covers the rest of the one before, so only left
 * edges are traced. Numbers to a tenth: small enough for the page.
 */
export function stripePaths(comb: CombShape, draw: number): string[] {
  const combX = combAt(draw);
  const rows = rowsFor(comb);
  const right = STRIP_W + 4;
  const step = STRIP_H / rows;
  const pulls = new Float64Array(rows + 1);
  for (let r = 0; r <= rows; r++) pulls[r] = REACH * carry(comb, r * step);
  return stripeEdges().map((x0) => {
    if (combX <= x0) return `M${x0} 0H${right}V${STRIP_H}H${x0}Z`;
    let d = `M${right} 0`;
    for (let r = 0; r <= rows; r++) {
      const x = combed(x0, combX, pulls[r] ?? 0);
      d += `L${Math.round(x * 10) / 10} ${Math.round(r * step * 10) / 10}`;
    }
    return `${d}L${right} ${STRIP_H}Z`;
  });
}
