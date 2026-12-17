import type { MobileElement } from "./elements";
import { hashString, sequence } from "./hash";

/**
 * The mobile as built: a tree of balanced arms, each carrying a sheet or a
 * smaller mobile at either end. Units are the sheet's: a sheet of area 1 is
 * about one unit across. y is up; every hanging point is measured down.
 */

/** Wire from an arm's end to what it carries. */
export const DROP = 0.42;
/** Clearance between anything that may swing past anything else. */
export const GAP = 0.2;
/** Shortest arm worth bending. */
export const MIN_ARM = 1.1;
/** Weight of the steel rod per unit of length (sheets weigh their area). */
export const ROD_WEIGHT = 0.06;
/** The top wire, from the ceiling hook to the first arm. */
export const TOP_DROP = 0.9;
/**
 * Arms are bent wire: a point x along the arm sits bend(x) below the pivot,
 * a curve that flattens on long arms so they droop, never hang.
 */
export const ARM_BEND = 0.05;
export const bend = (x: number) => (ARM_BEND * x * x) / (1 + 0.4 * Math.abs(x));

/** How many arms deep a pure cascade may go before ends carry pairs. */
const LEVELS = 6;

export type MobileNode = {
  kind: "arm" | "leaf";
  /** Parent arm, or -1 for the one hung from the ceiling. */
  parent: number;
  /** Which end of the parent: -1 the left, 1 the right, 0 the hook. */
  side: -1 | 0 | 1;
  /** Wire length from the parent's end (or the hook) to this node's hole. */
  drop: number;
  /** Arms: distance from the pivot to the left and right ends. */
  left: number;
  right: number;
  /** Arms: the two children; -1 for leaves. */
  leftChild: number;
  rightChild: number;
  /** Leaves: the element it carries; -1 for arms. */
  element: number;
  /** Everything this node carries, rod included. */
  weight: number;
  /** How far it can swing out from its own wire, turning freely. */
  reach: number;
  /** How far it hangs below its own hole. */
  depth: number;
  /** Its turn about its wire at rest, radians, relative to its parent. */
  restYaw: number;
  /** Arms down from the hook: 0 for the top arm. */
  level: number;
};

export type Mobile = {
  nodes: MobileNode[];
  /** Leaf node index per element, in element order. */
  leafOf: number[];
  /** Reach and depth of the whole, hung from the hook. */
  reach: number;
  depth: number;
};

type Plan =
  { kind: "leaf"; element: number } | { kind: "arm"; head: Plan; tail: Plan };

/**
 * A cascade, as the tradition hangs it: each arm carries the next piece at
 * one end and the rest of the mobile at the other. Long sets put pairs at
 * the ends, so the cascade never runs deeper than a few arms.
 */
function plan(items: readonly number[]): Plan | null {
  const [first] = items;
  if (first === undefined) return null;
  if (items.length === 1) return { kind: "leaf", element: first };
  // Long sets hang a sub-mobile at the head end, so no cascade runs deep.
  const headSize =
    items.length > LEVELS * 2
      ? Math.round(items.length * 0.4)
      : Math.max(1, Math.round(items.length / LEVELS));
  const head = plan(items.slice(0, headSize));
  const tail = plan(items.slice(headSize));
  if (!head) return tail;
  if (!tail) return head;
  return { kind: "arm", head, tail };
}

type Solved = {
  weight: number;
  reach: number;
  depth: number;
  build: (
    parent: number,
    side: -1 | 0 | 1,
    drop: number,
    level: number
  ) => number;
};

/**
 * Balances an arm: the pivot sits where the torques of both loads and the
 * rod's own weight cancel. With the head at -a and the tail at +b (a + b =
 * length), wHead * a = wTail * b + wRod * (b - a) / 2, so
 * a = length * (wTail + wRod / 2) / (wHead + wTail + wRod).
 */
export function pivot(length: number, head: number, tail: number) {
  const rod = ROD_WEIGHT * length;
  const total = head + tail + rod;
  const a = total > 0 ? (length * (tail + rod / 2)) / total : length / 2;
  return { a, b: length - a, weight: total };
}

/** Net torque about the pivot, for tests: zero when the arm hangs level. */
export function torque(node: MobileNode, nodes: readonly MobileNode[]): number {
  if (node.kind !== "arm") return 0;
  const head = nodes[node.leftChild]?.weight ?? 0;
  const tail = nodes[node.rightChild]?.weight ?? 0;
  const length = node.left + node.right;
  const rod = ROD_WEIGHT * length;
  return (
    head * node.left - tail * node.right - (rod * (node.right - node.left)) / 2
  );
}

export type BuildOptions = {
  /** Width over height of the frame the mobile hangs in. */
  aspect: number;
};

/**
 * Builds and balances the mobile for these elements. Each arm can be laid
 * out two ways: side by side (the ends far enough apart that the two loads
 * can turn without touching) or stacked (the tail hangs below the head, so
 * only the head's swing needs clearing). Either way nothing can collide,
 * whatever the turns. Each sub-mobile keeps a few of its best layouts and
 * the whole takes the one closest to the frame's shape.
 */
export function buildMobile(
  elements: readonly MobileElement[],
  { aspect }: BuildOptions
): Mobile {
  const nodes: MobileNode[] = [];
  const leafOf: number[] = elements.map(() => -1);
  const target = Number.isFinite(aspect) && aspect > 0 ? aspect : 1;

  const solve = (p: Plan, level: number): Solved[] => {
    if (p.kind === "leaf") {
      const el = elements[p.element];
      const reach = Math.max(0.05, el?.reach ?? 0.5);
      const depth = Math.max(0.05, el?.depth ?? 1);
      const weight = Math.max(0.05, el?.area ?? 1);
      const leaf: Solved = {
        weight,
        reach,
        depth,
        build: (parent, side, drop) => {
          const index = nodes.length;
          const turn = sequence(hashString(`${el?.slug ?? ""}:${p.element}`))();
          nodes.push({
            kind: "leaf",
            parent,
            side,
            drop,
            left: 0,
            right: 0,
            leftChild: -1,
            rightChild: -1,
            element: p.element,
            weight,
            reach,
            depth,
            // Every sheet rests turned a little away (23 to 57 degrees),
            // so the one turned square to you reads as chosen.
            restYaw: (turn < 0.5 ? -1 : 1) * (0.4 + Math.abs(turn - 0.5) * 1.2),
            level,
          });
          leafOf[p.element] = index;
          return index;
        },
      };
      return [leaf];
    }
    const heads = solve(p.head, level + 1);
    const tails = solve(p.tail, level + 1);
    const out: Solved[] = [];
    for (const head of heads) {
      for (const tail of tails) {
        for (const stacked of [false, true]) {
          out.push(arm(head, tail, stacked, level));
        }
      }
    }
    return frontier(out);
  };

  const arm = (
    head: Solved,
    tail: Solved,
    stacked: boolean,
    level: number
  ): Solved => {
    const length = stacked
      ? Math.max(MIN_ARM, head.reach + GAP * 1.5)
      : Math.max(MIN_ARM, head.reach + tail.reach + GAP);
    const headDrop = DROP;
    const tailDrop = stacked ? DROP + head.depth + GAP : DROP;
    const { a, b, weight } = pivot(length, head.weight, tail.weight);
    const reach = Math.max(a + head.reach, b + tail.reach);
    const depth = Math.max(headDrop + head.depth, tailDrop + tail.depth);
    return {
      weight,
      reach,
      depth,
      build: (parent, side, drop) => {
        const index = nodes.length;
        const turn = sequence(hashString(`arm:${level}:${nodes.length}`))();
        // Alternate arms carry their head on the right, so the cascade zigzags.
        const flip = level % 2 === 1;
        nodes.push({
          kind: "arm",
          parent,
          side,
          drop,
          left: flip ? b : a,
          right: flip ? a : b,
          leftChild: -1,
          rightChild: -1,
          element: -1,
          weight,
          reach,
          depth,
          // Arms stay near the picture plane, alternating a little.
          restYaw: (flip ? -1 : 1) * (0.12 + turn * 0.22),
          level,
        });
        const [l, r] = flip ? [tail, head] : [head, tail];
        const [ld, rd] = flip ? [tailDrop, headDrop] : [headDrop, tailDrop];
        const leftChild = l.build(index, -1, ld, level + 1);
        const rightChild = r.build(index, 1, rd, level + 1);
        const node = nodes[index];
        if (node) {
          node.leftChild = leftChild;
          node.rightChild = rightChild;
        }
        return index;
      },
    };
  };

  const root = plan(elements.map((_, i) => i));
  if (!root) return { nodes, leafOf, reach: 0, depth: 0 };
  // Of every way to hang it, the one whose outline best matches the frame.
  const cost = (s: Solved) =>
    Math.abs(Math.log((2 * s.reach) / (s.depth + TOP_DROP) / target));
  const solved = solve(root, 0).reduce((best, s) =>
    cost(s) < cost(best) - 1e-9 ? s : best
  );
  solved.build(-1, 0, TOP_DROP, 0);
  return {
    nodes,
    leafOf,
    reach: solved.reach,
    depth: TOP_DROP + solved.depth,
  };
}

/** How many layouts each sub-mobile keeps for its parent to choose from. */
const KEEP = 8;

/**
 * The layouts worth keeping: none wider and deeper than another, then
 * thinned to a spread of shapes from wide to tall.
 */
function frontier(all: Solved[]): Solved[] {
  const sorted = [...all].sort(
    (a, b) => a.reach - b.reach || a.depth - b.depth
  );
  const front: Solved[] = [];
  let bestDepth = Number.POSITIVE_INFINITY;
  for (const s of sorted) {
    if (s.depth < bestDepth - 1e-9) {
      front.push(s);
      bestDepth = s.depth;
    }
  }
  if (front.length <= KEEP) return front;
  const kept: Solved[] = [];
  for (let k = 0; k < KEEP; k++) {
    const s = front[Math.round((k * (front.length - 1)) / (KEEP - 1))];
    if (s && !kept.includes(s)) kept.push(s);
  }
  return kept;
}
