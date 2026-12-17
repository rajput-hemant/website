import {
  BAY,
  SITE_D,
  SITE_W,
  type Block,
  type Board,
  type Material,
} from "../model";
import { hull, lightVector, type Sun } from "../sun";
import { eyeOf, fitView, projector, type V3 } from "./camera";
import type { Pose } from "./poses";

/**
 * The model drawn through the scene's own camera (`camera.ts`), for the
 * poster and the no-WebGL fallback. The same sizes, the same eye and the same
 * fit the scene uses, so the crossfade lands on the same model at the same
 * size. No DOM, no three.js.
 */

/** Model units, shared with the scene. */
export const STOREY = 0.3;
/** The recessed reveal under each storey's slab, so storeys can be counted. */
export const REVEAL = 0.035;
/** The site card's thickness on top of the plinth. */
export const CARD = 0.03;
export const PLINTH: {
  readonly w: number;
  readonly d: number;
  readonly h: number;
} = {
  w: 7.4,
  d: 5,
  h: 0.36,
};
export const SITE: { readonly w: number; readonly d: number } = {
  w: SITE_W * BAY,
  d: SITE_D * BAY,
};
/** Room over the tallest roof for a pin's head, model units. */
export const PIN_ROOM = 0.3;
/** How high a pointed-at piece lifts off the site, model units. */
export const LIFT = 0.16;

/** A block's centre on the site, in model units (x east, z south). */
export const blockCenter = (b: Block) => ({
  x: (b.i + b.cols / 2) * BAY - SITE.w / 2,
  z: (b.j + b.rows / 2) * BAY - SITE.d / 2,
});

export const blockHeight = (b: Pick<Block, "storeys">) => b.storeys * STOREY;

/**
 * What the camera fits for a board: the plinth's eight corners and the
 * site's footprint raised to the tallest roof plus room for its pins. An
 * empty site fits the plinth and a low band over it.
 */
export function boundsOf(board: Pick<Board, "blocks">): V3[] {
  const tallest = board.blocks.reduce(
    (top, b) => Math.max(top, blockHeight(b)),
    0
  );
  const top = CARD + tallest + PIN_ROOM;
  const hw = PLINTH.w / 2;
  const hd = PLINTH.d / 2;
  const sw = SITE.w / 2;
  const sd = SITE.d / 2;
  const points: V3[] = [];
  for (const x of [-hw, hw])
    for (const z of [-hd, hd])
      for (const y of [-PLINTH.h, 0]) points.push({ x, y, z });
  for (const x of [-sw, sw])
    for (const z of [-sd, sd]) points.push({ x, y: top, z });
  return points;
}

export type Face = {
  points: string;
  /** Darkening over the material, 0..1. */
  shade: number;
};

export type DrawnBlock = {
  id: string;
  material: Material;
  faces: Face[];
  /** Storey lines on the visible sides, or the frame's members for basswood. */
  lines: string[];
  /** Where a pin would stand, just above the roof. */
  pin: { x: number; y: number };
};

export type Drawing = {
  width: number;
  height: number;
  plinth: Face[];
  card: string;
  shadows: string[];
  blocks: DrawnBlock[];
  /** The site's centre on the stage, where the night lamp's pool falls. */
  centre: { x: number; y: number; rx: number; ry: number };
};

const f = (n: number) => n.toFixed(1);

/**
 * Projects the model for `pose` into a `width` by `height` stage (CSS
 * pixels), through the scene's fitted camera, lit by `light`. Pieces in
 * `lifted` stand {@link LIFT} off the site, as the scene lifts them.
 */
export function drawModel(
  board: Board,
  pose: Pick<Pose, "yaw" | "pitch">,
  light: Sun,
  width = 800,
  height = 500,
  lifted: ReadonlySet<string> = new Set()
): Drawing {
  const view = fitView(boundsOf(board), pose.yaw, pose.pitch, width / height);
  const project = projector(view, width, height);
  const cy = Math.cos(pose.yaw);
  const sy = Math.sin(pose.yaw);
  // The eye in the plinth's own frame (the turn undone), to tell which faces it sees.
  const { eye: world } = eyeOf(view);
  const eye = {
    x: world.x * cy - world.z * sy,
    y: world.y,
    z: world.x * sy + world.z * cy,
  };
  const poly = (vs: V3[]) =>
    vs
      .map(project)
      .map((p) => `${f(p.x)},${f(p.y)}`)
      .join(" ");
  const depth = (v: V3) => project(v).depth;

  const sun = lightVector(light);
  const lambert = (n: V3) =>
    Math.max(0, n.x * sun.x + n.y * sun.y + n.z * sun.z);
  const shadeFor = (n: V3) => 0.34 - 0.3 * lambert(n);
  const faces = (n: V3, at: V3) =>
    n.x * (eye.x - at.x) + n.y * (eye.y - at.y) + n.z * (eye.z - at.z) > 0;

  /** The visible faces of an axis-aligned box. */
  function box(
    x0: number,
    x1: number,
    y0: number,
    y1: number,
    z0: number,
    z1: number
  ) {
    const out: { face: Face; normal: V3; at: V3[] }[] = [];
    const sides: { normal: V3; at: V3[] }[] = [
      {
        normal: { x: 1, y: 0, z: 0 },
        at: [
          { x: x1, y: y0, z: z0 },
          { x: x1, y: y0, z: z1 },
          { x: x1, y: y1, z: z1 },
          { x: x1, y: y1, z: z0 },
        ],
      },
      {
        normal: { x: -1, y: 0, z: 0 },
        at: [
          { x: x0, y: y0, z: z0 },
          { x: x0, y: y0, z: z1 },
          { x: x0, y: y1, z: z1 },
          { x: x0, y: y1, z: z0 },
        ],
      },
      {
        normal: { x: 0, y: 0, z: 1 },
        at: [
          { x: x0, y: y0, z: z1 },
          { x: x1, y: y0, z: z1 },
          { x: x1, y: y1, z: z1 },
          { x: x0, y: y1, z: z1 },
        ],
      },
      {
        normal: { x: 0, y: 0, z: -1 },
        at: [
          { x: x0, y: y0, z: z0 },
          { x: x1, y: y0, z: z0 },
          { x: x1, y: y1, z: z0 },
          { x: x0, y: y1, z: z0 },
        ],
      },
    ];
    for (const side of sides) {
      const [a] = side.at;
      if (!a || !faces(side.normal, a)) continue;
      out.push({
        face: { points: poly(side.at), shade: shadeFor(side.normal) },
        ...side,
      });
    }
    const top = [
      { x: x0, y: y1, z: z0 },
      { x: x1, y: y1, z: z0 },
      { x: x1, y: y1, z: z1 },
      { x: x0, y: y1, z: z1 },
    ];
    const up = { x: 0, y: 1, z: 0 };
    out.push({
      face: { points: poly(top), shade: Math.max(0, shadeFor(up) - 0.12) },
      normal: up,
      at: top,
    });
    return out;
  }

  const hw = PLINTH.w / 2;
  const hd = PLINTH.d / 2;
  const plinth = box(-hw, hw, -PLINTH.h, 0, -hd, hd).map((s) => s.face);
  const card = poly([
    { x: -SITE.w / 2 - 0.19, y: CARD, z: -SITE.d / 2 - 0.04 },
    { x: SITE.w / 2 + 0.19, y: CARD, z: -SITE.d / 2 - 0.04 },
    { x: SITE.w / 2 + 0.19, y: CARD, z: SITE.d / 2 + 0.04 },
    { x: -SITE.w / 2 - 0.19, y: CARD, z: SITE.d / 2 + 0.04 },
  ]);

  // Shadows on the card, away from the light by height / tan(elevation).
  const el = Math.max(light.elevation, 4) * (Math.PI / 180);
  const reach = 1 / Math.tan(el);
  const level = Math.hypot(sun.x, sun.z) || 1;
  const dx = -sun.x / level;
  const dz = -sun.z / level;
  const shadows = board.blocks.map((b) => {
    const c = blockCenter(b);
    const w = (b.cols * BAY) / 2;
    const d = (b.rows * BAY) / 2;
    // A lifted piece's shadow falls a little further, and its base no longer touches it.
    const lift = lifted.has(b.id) ? LIFT : 0;
    const tall = blockHeight(b) + lift;
    const h = Math.min(tall * reach, tall * 7);
    const near = lift * Math.min(reach, 7);
    const base = [
      { x: c.x - w, z: c.z - d },
      { x: c.x + w, z: c.z - d },
      { x: c.x + w, z: c.z + d },
      { x: c.x - w, z: c.z + d },
    ];
    const all = [
      ...base.map((p) => ({ x: p.x + dx * near, z: p.z + dz * near })),
      ...base.map((p) => ({ x: p.x + dx * h, z: p.z + dz * h })),
    ]
      .map((p) => project({ x: p.x, y: CARD, z: p.z }))
      .map((p): [number, number] => [p.x, p.y]);
    return hull(all)
      .map(([x, y]) => `${f(x)},${f(y)}`)
      .join(" ");
  });

  const blocks = [...board.blocks]
    .sort((a, b) => {
      const ca = blockCenter(a);
      const cb = blockCenter(b);
      // Farther first, so nearer pieces paint over them.
      return (
        depth({ x: cb.x, y: 0, z: cb.z }) - depth({ x: ca.x, y: 0, z: ca.z })
      );
    })
    .map((b): DrawnBlock => {
      const c = blockCenter(b);
      const w = (b.cols * BAY) / 2;
      const d = (b.rows * BAY) / 2;
      const lift = lifted.has(b.id) ? LIFT : 0;
      const floor = CARD + lift;
      const top = floor + blockHeight(b);
      const x0 = c.x - w;
      const x1 = c.x + w;
      const z0 = c.z - d;
      const z1 = c.z + d;
      const pinAt = project({ x: c.x, y: top + 0.12, z: c.z });
      const lines: string[] = [];
      const seg = (a: V3, z: V3) => {
        const p = project(a);
        const q = project(z);
        return `M${f(p.x)} ${f(p.y)}L${f(q.x)} ${f(q.y)}`;
      };
      if (b.material === "wood") {
        // The frame: columns on the bay grid, a slab at every storey, the top left open.
        for (let i = 0; i <= b.cols; i++)
          for (let j = 0; j <= b.rows; j++) {
            const x = x0 + i * BAY;
            const z = z0 + j * BAY;
            lines.push(seg({ x, y: floor, z }, { x, y: top, z }));
          }
        for (let s = 0; s < b.storeys; s++) {
          const y = floor + s * STOREY + 0.015;
          lines.push(
            seg({ x: x0, y, z: z0 }, { x: x1, y, z: z0 }),
            seg({ x: x1, y, z: z0 }, { x: x1, y, z: z1 }),
            seg({ x: x1, y, z: z1 }, { x: x0, y, z: z1 }),
            seg({ x: x0, y, z: z1 }, { x: x0, y, z: z0 })
          );
        }
        return {
          id: b.id,
          material: b.material,
          faces: [],
          lines,
          pin: { x: pinAt.x, y: pinAt.y },
        };
      }
      const sides = box(x0, x1, floor, top, z0, z1);
      for (const { normal, at } of sides) {
        if (normal.y) continue;
        const [a, bb] = [at[0], at[1]];
        if (!a || !bb) continue;
        for (let s = 1; s < b.storeys; s++) {
          const y = floor + s * STOREY;
          lines.push(seg({ ...a, y }, { ...bb, y }));
        }
      }
      return {
        id: b.id,
        material: b.material,
        faces: sides.map((s) => s.face),
        lines,
        pin: { x: pinAt.x, y: pinAt.y },
      };
    });

  const mid = project({ x: 0, y: CARD, z: 0 });
  const east = project({ x: hw, y: CARD, z: 0 });
  const south = project({ x: 0, y: CARD, z: hd });
  const rx = Math.hypot(east.x - mid.x, east.y - mid.y);
  const ry = Math.max(8, Math.abs(south.y - mid.y));

  return {
    width,
    height,
    plinth,
    card,
    shadows,
    blocks,
    centre: { x: mid.x, y: mid.y, rx, ry },
  };
}
