/**
 * A balance toy for a study (Lab): the study's own sheet stands on a stem
 * above a single point, and its tags hang as weights from two drooping
 * arms. The tags are shared out left and right in the order the study
 * lists them, the left ones evenly along their arm, the right ones spaced
 * so their moments about the point sum to the left's: it stands level on
 * its point. Every weight hangs below the point and outweighs the sheet
 * above it, so the toy rights itself: pushed, it rocks and comes back.
 */

export type Side = -1 | 0 | 1;

export type RockerWeight = {
  /** The tag it carries, or "" for the plain ballast of an untagged study. */
  tag: string;
  side: Side;
  /** Signed reach from the point (left negative), in arm units. */
  x: number;
  /** Depth below the point, in arm units. */
  y: number;
};

export type Rocker = {
  weights: RockerWeight[];
  /** Mass and height of the standing sheet, as a share of one weight. */
  body: { mass: number; height: number };
  /** Depth of the whole toy's centre of mass below the point (> 0: it rights itself). */
  depth: number;
  /** Natural angular frequency of its rocking, rad/s. */
  omega: number;
  /** Damping ratio of its rocking. */
  zeta: number;
};

/** The standing sheet. */
const BODY = { mass: 0.6, height: 0.75 };
/** How far the arms droop: depth at the point, and per unit of reach. */
const DROOP_AT = 0.25;
/** How far a weight hangs below its arm, on its wire. */
export const DROP = DROOP_AT;
const DROOP_PER = 0.55;
/** Gravity in arm units, chosen so a toy rocks about every two and a half seconds. */
const G = 20;

/** The arm's depth below the point at reach `x` on an arm `reach` long: it curves down toward its end. */
const arm = (x: number, reach: number) =>
  reach > 0 ? DROOP_PER * reach * Math.pow(Math.abs(x) / reach, 1.5) : 0;

export function rocker(tags: readonly string[]): Rocker {
  const n = tags.length;
  const weights: RockerWeight[] = [];
  if (n === 0) {
    weights.push({ tag: "", side: 0, x: 0, y: 1.2 });
  } else if (n === 1) {
    weights.push({ tag: tags[0] ?? "", side: 0, x: 0, y: 1.1 });
  } else {
    const left = tags.filter((_, i) => i % 2 === 0);
    const right = tags.filter((_, i) => i % 2 === 1);
    const unit = 1 / left.length;
    const leftMoment = (unit * left.length * (left.length + 1)) / 2;
    const spacing = leftMoment / ((right.length * (right.length + 1)) / 2);
    const leftReach = unit * left.length;
    const rightReach = spacing * right.length;
    left.forEach((tag, k) => {
      const x = -unit * (k + 1);
      weights.push({ tag, side: -1, x, y: arm(x, leftReach) + DROOP_AT });
    });
    right.forEach((tag, k) => {
      const x = spacing * (k + 1);
      weights.push({ tag, side: 1, x, y: arm(x, rightReach) + DROOP_AT });
    });
  }
  const mass = weights.length + BODY.mass;
  const below = weights.reduce((sum, w) => sum + w.y, 0);
  const depth = (below - BODY.mass * BODY.height) / mass;
  const inertia =
    weights.reduce((sum, w) => sum + w.x * w.x + w.y * w.y, 0) +
    BODY.mass * BODY.height * BODY.height;
  const omega = Math.min(
    4,
    Math.max(1.6, Math.sqrt((G * mass * Math.max(depth, 0.05)) / inertia))
  );
  return { weights, body: BODY, depth, omega, zeta: 0.2 };
}

/** The sum of the weights' moments about the point: zero when it balances. */
export function moment(r: Rocker): number {
  return r.weights.reduce((sum, w) => sum + w.x, 0);
}

const list = (names: readonly string[]) =>
  names.length <= 1
    ? (names[0] ?? "")
    : `${names.slice(0, -1).join(", ")} and ${names.at(-1) ?? ""}`;

/** The wall label's sentence for a toy, from its tags alone. */
export function readRocker(r: Rocker): string {
  const left = r.weights.filter((w) => w.side === -1).map((w) => w.tag);
  const right = r.weights.filter((w) => w.side === 1).map((w) => w.tag);
  const keel = r.weights.find((w) => w.side === 0);
  if (keel && keel.tag === "") {
    return "No tags: a plain ballast below the point keeps it upright.";
  }
  if (keel) {
    return `${keel.tag} hangs on the keel straight below the point, and keeps it upright.`;
  }
  const even = left.length === right.length;
  return `${list(left)} ${left.length === 1 ? "rides" : "ride"} the left arm, ${list(right)} the right${even ? ", spaced the same" : ", set further out so the two sides weigh the same about the point"}. It stands level and rocks back upright.`;
}

/** The arm from the point out to its farthest weight on one side, in arm units; each weight hangs `DROP` below it. */
export function armPoints(r: Rocker, side: -1 | 1): { x: number; y: number }[] {
  const reach = r.weights
    .filter((w) => w.side === side)
    .reduce((far, w) => Math.max(far, Math.abs(w.x)), 0);
  if (reach === 0) return [];
  const out: { x: number; y: number }[] = [];
  for (let i = 0; i <= 12; i += 1) {
    const x = (side * reach * i) / 12;
    out.push({ x, y: arm(x, reach) });
  }
  return out;
}
