import type { Form, Side } from "../gallery";

/**
 * Each form as flat silhouettes: the plates draw them as they are and the 3D
 * rooms extrude them, so a work has one shape in both.
 */
/** A work's silhouette in metres, x right and y up from the plinth top's centre. */
export type Shape =
  | { kind: "poly"; points: readonly (readonly [number, number])[] }
  | {
      kind: "disc";
      cx: number;
      cy: number;
      r: number;
      hole?: number | undefined;
    };

/** A work's height in metres, from its plan digit (4 to 9). */
export function workHeight(height: number) {
  return 0.45 + height * 0.11;
}

/** How many blocks a stack is cut into: one per tool, at least two. */
export const stackBlocks = (tools: number) =>
  Math.max(2, Math.min(9, Math.round(tools)));

/**
 * The silhouettes the plates draw, one or more pieces a form. A stack is
 * cut into one block per tool (`tools`), so its blocks and its plinth's
 * notches count the same.
 */
export function silhouette(form: Form, h: number, tools = 4): Shape[] {
  const rect = (x0: number, y0: number, x1: number, y1: number): Shape => ({
    kind: "poly",
    points: [
      [x0, y0],
      [x1, y0],
      [x1, y1],
      [x0, y1],
    ],
  });
  switch (form) {
    case "monolith":
      return [rect(-0.11, 0, 0.11, h)];
    case "ring":
      return [{ kind: "disc", cx: 0, cy: h / 2, r: h / 2, hole: h * 0.3 }];
    case "stack": {
      const n = stackBlocks(tools);
      const step = h / n;
      // Each block steps in from the one below, the whole cairn tapering
      // by the same amount however many blocks it has.
      const taper = 0.15 / (n - 1);
      const gap = Math.min(0.015, step * 0.1);
      return Array.from({ length: n }, (_, i) =>
        rect(
          -0.3 + i * taper,
          i * step,
          0.3 - i * taper - (i % 2) * 0.06,
          (i + 1) * step - gap
        )
      );
    }
    case "arch": {
      const points: [number, number][] = [[-0.3, 0]];
      for (let i = 0; i <= 12; i++) {
        const a = Math.PI - (i / 12) * Math.PI;
        points.push([Math.cos(a) * 0.3, h - 0.3 + Math.sin(a) * 0.3]);
      }
      points.push([0.3, 0], [0.16, 0]);
      for (let i = 12; i >= 0; i--) {
        const a = Math.PI - (i / 12) * Math.PI;
        points.push([Math.cos(a) * 0.16, h - 0.3 + Math.sin(a) * 0.16]);
      }
      points.push([-0.16, 0]);
      return [{ kind: "poly", points }];
    }
    case "orb":
      return [
        rect(-0.04, 0, 0.04, h * 0.25),
        { kind: "disc", cx: 0, cy: h * 0.25 + h * 0.36, r: h * 0.36 },
      ];
    case "fold":
      return [
        {
          kind: "poly",
          points: [
            [-0.32, 0],
            [0.3, 0],
            [0.12, h * 0.42],
            [0.28, h],
            [-0.2, h * 0.7],
            [-0.04, h * 0.36],
          ],
        },
      ];
    case "colonnade":
      return [-0.24, 0, 0.24].map((x, i) =>
        rect(x - 0.05, 0, x + 0.05, h * (1 - Math.abs(i - 1) * 0.18))
      );
    case "lintel":
      return [
        rect(-0.3, 0, -0.18, h - 0.12),
        rect(0.18, 0, 0.3, h - 0.12),
        rect(-0.38, h - 0.12, 0.38, h),
      ];
    case "slab":
      return [
        {
          kind: "poly",
          points: [
            [-0.3, 0],
            [-0.1, 0],
            [0.3, h],
            [0.1, h],
          ],
        },
      ];
  }
}

/**
 * How deep a piece is cut, in metres. Every work has real volume, so the
 * three-quarter and side views on the orbit show a different body: the
 * monolith is a square pillar, the colonnade's shafts are square, the stack
 * is a cairn of blocks as deep as each is wide, and the thin forms (fold,
 * slab, arch) are cut thick enough to read as solids from the side.
 */
export function pieceDepth(form: Form, shape: Shape): number {
  if (form === "stack" && shape.kind === "poly") {
    let left = Infinity;
    let right = -Infinity;
    for (const [x] of shape.points) {
      left = Math.min(left, x);
      right = Math.max(right, x);
    }
    return (right - left) * 0.85;
  }
  switch (form) {
    case "monolith":
      return 0.22;
    case "colonnade":
      return 0.1;
    case "arch":
      return 0.3;
    case "fold":
      return 0.34;
    case "slab":
      return 0.3;
    case "lintel":
      return 0.26;
    default:
      return 0.2;
  }
}

/** The turn (about y, radians) every work takes toward the visitor's side of its bay. */
export function workTurn(side: Side) {
  return side * -0.55;
}
