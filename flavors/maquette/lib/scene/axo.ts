import {
  BAY,
  DEFAULT_SITE,
  siteOf,
  type Block,
  type Board,
  type Material,
  type Site,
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

/** A board as the helpers below read it: blocks may be a read-only list. */
type LooseBoard = { blocks: readonly Block[]; site?: Site };

/** Model units, shared with the scene. */
export const STOREY = 0.3;
/** The recessed reveal under each storey's slab, so storeys can be counted. */
export const REVEAL = 0.035;
/** The site card's thickness on top of the plinth. */
export const CARD = 0.03;
type Size = { readonly w: number; readonly d: number };

/** A site's card in model units. */
export const siteSize = (site: Site): Size => ({
  w: site.w * BAY,
  d: site.d * BAY,
});

/** The plinth under a site: a timber border round the card, 0.36 deep. */
export const plinthOf = (site: Site): Size & { readonly h: number } => ({
  w: site.w * BAY + 0.68,
  d: site.d * BAY + 0.38,
  h: 0.36,
});

/** The full site and its plinth, 16 by 11 bays. */
export const SITE = siteSize(DEFAULT_SITE);
export const PLINTH = plinthOf(DEFAULT_SITE);
/** Room over the tallest roof for a pin's head, model units. */
export const PIN_ROOM = 0.3;
/** How high a pointed-at piece lifts off the site, model units. */
export const LIFT = 0.16;

/** A block's centre on its site, in model units (x east, z south). */
export const blockCenter = (b: Block, site: Site = DEFAULT_SITE) => ({
  x: (b.i + b.cols / 2) * BAY - (site.w * BAY) / 2,
  z: (b.j + b.rows / 2) * BAY - (site.d * BAY) / 2,
});

/**
 * The two-by-two bays a dropped block covers, centred on site point
 * (`x`, `z`), model units; null off the card.
 */
export function bayAt(site: Site, x: number, z: number) {
  const { w, d } = siteSize(site);
  const i = Math.round((x + w / 2) / BAY - 1);
  const j = Math.round((z + d / 2) / BAY - 1);
  if (i < 0 || j < 0 || i + 2 > site.w || j + 2 > site.d) return null;
  return { i, j };
}

export const blockHeight = (b: Pick<Block, "storeys">) => b.storeys * STOREY;

/** Where a block's first storey starts: on the card, or on the storeys under it. */
export const blockFloor = (b: Pick<Block, "base">) =>
  CARD + (b.base ?? 0) * STOREY;

/** Trees on the full 16 by 11 site; a smaller site plants fewer. */
export const TREES = 6;

/** A seeded jitter in -0.5..0.5, so trees stand where they stood last visit. */
export const jitter = (k: number) => {
  const x = Math.sin(k * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x) - 0.5;
};

/** One dowel tree on the card: where it stands, model units, and its height. */
export type Tree = { x: number; z: number; h: number };

/**
 * The site's dowel trees, the scene's and the poster's alike: on bays at
 * least one clear of every block, spread by a stride, as many as the
 * site's area allows, a little off the bay grid so they read as planted.
 * None on the project page's turntable (`none`). Also where the scale
 * figure stands when no piece is chosen: beside the first tree.
 */
export function treesOf(
  board: LooseBoard,
  none = false
): { trees: Tree[]; rest: { x: number; z: number } } {
  const site = siteOf(board);
  const blocks = board.blocks;
  const count = none ? 0 : Math.round((TREES * site.w * site.d) / (16 * 11));
  const taken = (i: number, j: number) =>
    blocks.some(
      (b) =>
        i >= b.i - 1 && i <= b.i + b.cols && j >= b.j - 1 && j <= b.j + b.rows
    );
  const free: [number, number][] = [];
  for (let j = 1; j < site.d - 1; j += 2)
    for (let i = 1; i < site.w - 1; i += 3) if (!taken(i, j)) free.push([i, j]);
  const step = Math.max(1, Math.floor(free.length / Math.max(1, count)));
  const { w: sw, d: sd } = siteSize(site);
  const cells = free.filter((_, k) => k % step === 0).slice(0, count);
  const trees = cells.map(([i, j], k) => ({
    x: (i + 0.5 + jitter(i * 31 + j) * 0.7) * BAY - sw / 2,
    z: (j + 0.5 + jitter(j * 17 + i * 3) * 0.7) * BAY - sd / 2,
    h: 0.3 + ((k * 37) % 10) / 100,
  }));
  const [ti, tj] = cells[0] ?? [1, site.d - 2];
  return {
    trees,
    rest: { x: (ti + 1.1) * BAY - sw / 2, z: (tj + 0.6) * BAY - sd / 2 },
  };
}

/**
 * Half the scale figure's outline (1.8 m at 1:100, 0.18 units), mirrored:
 * feet, legs, hips, arms, shoulders, neck. The head is a circle on top.
 */
export const FIGURE_HALF: readonly (readonly [number, number])[] = [
  [0.004, 0],
  [0.013, 0],
  [0.012, 0.085],
  [0.019, 0.088],
  [0.02, 0.1],
  [0.021, 0.14],
  [0.016, 0.152],
  [0.005, 0.154],
  [0.004, 0.158],
];
/** The figure's head: centre height and radius, model units. */
export const FIGURE_HEAD = { y: 0.168, r: 0.011 };

/** Where the scale figure stands: by the chosen piece's south-east corner, or at rest. */
export function figureAt(
  board: LooseBoard & Pick<Board, "focus">,
  rest: { x: number; z: number }
) {
  const site = siteOf(board);
  const near = board.focus
    ? board.blocks.find((b) => b.id === board.focus)
    : undefined;
  if (!near) return rest;
  const c = blockCenter(near, site);
  return {
    x: c.x + (near.cols * BAY) / 2 + 0.14,
    z: c.z + (near.rows * BAY) / 2 + 0.08,
  };
}

/**
 * What the camera fits for a board: the plinth's eight corners and the
 * site's footprint raised to the tallest roof plus room for its pins. An
 * empty site fits the plinth and a low band over it.
 */
export function boundsOf(
  board: LooseBoard,
  /** Fit this block with room round it instead (a dolly to one piece). */
  dolly: string | null = null
): V3[] {
  const site = siteOf(board);
  const near = dolly ? board.blocks.find((b) => b.id === dolly) : undefined;
  if (near) {
    const c = blockCenter(near, site);
    // The piece, a third again round it and three bays at least, so its
    // neighbours stand as context and its pin and figure stay in frame.
    const span = Math.max(near.cols, near.rows, 3);
    const pad = Math.max(3, span * 0.35);
    const w = ((near.cols + 2 * pad) * BAY) / 2;
    const d = ((near.rows + 2 * pad) * BAY) / 2;
    const top = blockFloor(near) + blockHeight(near) + LIFT + PIN_ROOM * 1.6;
    // The frame also takes in the whole quarter of the plinth the piece
    // stands in (and its foot): the nearer corner with both its edges out
    // to the plinth's middle, so the piece is seen standing on its corner
    // of the site and the plinth's edges leave the stage only half way
    // along, never just past the corner. It never runs past the plinth
    // into the empty room.
    const plinth = plinthOf(site);
    const hw = plinth.w / 2;
    const hd = plinth.d / 2;
    const x0 = Math.max(-hw, Math.min(c.x - w, c.x < 0 ? -hw : 0));
    const x1 = Math.min(hw, Math.max(c.x + w, c.x < 0 ? 0 : hw));
    const z0 = Math.max(-hd, Math.min(c.z - d, c.z < 0 ? -hd : 0));
    const z1 = Math.min(hd, Math.max(c.z + d, c.z < 0 ? 0 : hd));
    const points: V3[] = [];
    for (const x of [x0, x1])
      for (const z of [z0, z1])
        for (const y of [-plinth.h, top]) points.push({ x, y, z });
    return points;
  }
  const tallest = board.blocks.reduce(
    (top, b) => Math.max(top, blockFloor(b) - CARD + blockHeight(b)),
    0
  );
  const top = CARD + tallest + PIN_ROOM;
  const plinth = plinthOf(site);
  const card = siteSize(site);
  const hw = plinth.w / 2;
  const hd = plinth.d / 2;
  const sw = card.w / 2;
  const sd = card.d / 2;
  const points: V3[] = [];
  for (const x of [-hw, hw])
    for (const z of [-hd, hd])
      for (const y of [-plinth.h, 0]) points.push({ x, y, z });
  for (const x of [-sw, sw])
    for (const z of [-sd, sd]) points.push({ x, y: top, z });
  return points;
}

/**
 * The pieces a page lights while the rest stand back as foam: on Now, the
 * pieces under revision (the basswood frames still going up), so the
 * month's work reads against a ghosted site. Null where nothing is set
 * back (another page, or nothing going up this month).
 */
export function litOf(
  board: Pick<LooseBoard, "blocks">,
  route: string
): ReadonlySet<string> | null {
  if (route !== "now") return null;
  const going = board.blocks.filter((b) => b.material === "wood");
  return going.length > 0 ? new Set(going.map((b) => b.id)) : null;
}

/** How far the guided move swings the plinth toward a chosen piece, radians at most. */
const SWING = 0.38;

/**
 * The yaw the camera settles at for a board: the route's pose, or, on the
 * index with a piece chosen, swung toward the piece so it comes round to
 * the near side of the site and shows its long face, as a guide turns a
 * model to the piece under discussion.
 */
export function focusYaw(board: LooseBoard, yaw: number, dolly: string | null) {
  const near = dolly ? board.blocks.find((b) => b.id === dolly) : undefined;
  if (!near) return yaw;
  const site = siteOf(board);
  const half = siteSize(site).w / 2 || 1;
  const c = blockCenter(near, site);
  return yaw + Math.max(-SWING, Math.min(SWING, (c.x / half) * SWING));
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
  /** The part the section plane cut away, as dashed hidden lines. */
  ghost: string;
  /** The cut face, hatched, with its storey and bay-row lines; `open` for a frame's section sheet. */
  cut: { points: string; lines: string; open?: boolean } | null;
  /** Not built yet (the work page's storeys above the one being read): drawn only in hidden line. */
  planned: boolean;
  /** Another piece while one is chosen on the index: set back, as foam context. */
  ghosted: boolean;
};

export type Drawing = {
  width: number;
  height: number;
  plinth: Face[];
  card: string;
  shadows: string[];
  blocks: DrawnBlock[];
  /** The basswood line round the chosen piece's footprint, on the card; empty without one. */
  base: string;
  /** The site's centre on the stage, where the night lamp's pool falls. */
  centre: { x: number; y: number; rx: number; ry: number };
  /** The dowel trees: each stem as a path and its crown's centre and radius, far first. */
  trees: { stem: string; x: number; y: number; r: number }[];
  /** The scale figure cut from grey card, as a polygon, and its head. */
  figure: { body: string; head: { x: number; y: number; r: number } };
  /**
   * Where the section's labels stand on the cut face, as the scene places
   * them: beside each storey band (ground first), and over the cut's top
   * edge. Null when no plane cuts the page's piece.
   */
  cutMarks: {
    storeys: { x: number; y: number }[];
    top: { x: number; y: number };
  } | null;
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
  lifted: ReadonlySet<string> = new Set(),
  {
    dolly = null,
    cut = null,
    built = Number.POSITIVE_INFINITY,
    bare = false,
    lit = null,
  }: {
    /** Fit the camera to this piece and its neighbours, as the index's dolly does. */
    dolly?: string | null;
    /** The section plane across x, model units: the focus piece is cut away east of it. */
    cut?: number | null;
    /** Storeys standing: a block whose base is at or above this is drawn as planned, in dashes. */
    built?: number;
    /** No trees on the card (the project page's turntable). */
    bare?: boolean;
    /** Only these pieces in their material; the rest ghosted (`litOf`). */
    lit?: ReadonlySet<string> | null;
  } = {}
): Drawing {
  const site = siteOf(board);
  const card0 = siteSize(site);
  const plinth0 = plinthOf(site);
  const turn = focusYaw(board, pose.yaw, dolly);
  const view = fitView(
    boundsOf(board, dolly),
    turn,
    pose.pitch,
    width / height
  );
  const project = projector(view, width, height);
  const cy = Math.cos(turn);
  const sy = Math.sin(turn);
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
  /** A box's twelve edges as path segments. */
  const outline = (
    x0: number,
    x1: number,
    y0: number,
    y1: number,
    z0: number,
    z1: number
  ) => {
    const out: string[] = [];
    const edge = (a: V3, b: V3) => {
      const p = project(a);
      const q = project(b);
      out.push(`M${f(p.x)} ${f(p.y)}L${f(q.x)} ${f(q.y)}`);
    };
    for (const y of [y0, y1]) {
      edge({ x: x0, y, z: z0 }, { x: x1, y, z: z0 });
      edge({ x: x1, y, z: z0 }, { x: x1, y, z: z1 });
      edge({ x: x1, y, z: z1 }, { x: x0, y, z: z1 });
      edge({ x: x0, y, z: z1 }, { x: x0, y, z: z0 });
    }
    for (const x of [x0, x1])
      for (const z of [z0, z1]) edge({ x, y: y0, z }, { x, y: y1, z });
    return out;
  };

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

  const hw = plinth0.w / 2;
  const hd = plinth0.d / 2;
  const plinth = box(-hw, hw, -plinth0.h, 0, -hd, hd).map((s) => s.face);
  const card = poly([
    { x: -card0.w / 2 - 0.19, y: CARD, z: -card0.d / 2 - 0.04 },
    { x: card0.w / 2 + 0.19, y: CARD, z: -card0.d / 2 - 0.04 },
    { x: card0.w / 2 + 0.19, y: CARD, z: card0.d / 2 + 0.04 },
    { x: -card0.w / 2 - 0.19, y: CARD, z: card0.d / 2 + 0.04 },
  ]);

  // Shadows on the card, away from the light by height / tan(elevation).
  const el = Math.max(light.elevation, 4) * (Math.PI / 180);
  const reach = 1 / Math.tan(el);
  const level = Math.hypot(sun.x, sun.z) || 1;
  const dx = -sun.x / level;
  const dz = -sun.z / level;
  const standing = (b: Board["blocks"][number]) => (b.base ?? 0) < built;
  const chosen = dolly ? board.blocks.find((b) => b.id === dolly) : undefined;
  const isGhost = (b: Board["blocks"][number]) =>
    chosen ? b.id !== chosen.id : !!lit && !lit.has(b.id);
  let base = "";
  if (chosen) {
    const c = blockCenter(chosen, site);
    const w = (chosen.cols * BAY) / 2 + 0.06;
    const d = (chosen.rows * BAY) / 2 + 0.06;
    base = poly([
      { x: c.x - w, y: CARD + 0.003, z: c.z - d },
      { x: c.x + w, y: CARD + 0.003, z: c.z - d },
      { x: c.x + w, y: CARD + 0.003, z: c.z + d },
      { x: c.x - w, y: CARD + 0.003, z: c.z + d },
    ]);
  }
  const shadows = board.blocks.filter(standing).map((b) => {
    const c = blockCenter(b, site);
    const w = (b.cols * BAY) / 2;
    const d = (b.rows * BAY) / 2;
    // A lifted piece's shadow falls a little further, and its base no longer touches it.
    const lift = lifted.has(b.id) ? LIFT : 0;
    const tall = blockFloor(b) - CARD + blockHeight(b) + lift;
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
      const ca = blockCenter(a, site);
      const cb = blockCenter(b, site);
      // Farther first, so nearer pieces paint over them; a stack bottom up.
      return (
        depth({ x: cb.x, y: 0, z: cb.z }) - depth({ x: ca.x, y: 0, z: ca.z }) ||
        (a.base ?? 0) - (b.base ?? 0)
      );
    })
    .map((b): DrawnBlock => {
      const c = blockCenter(b, site);
      const w = (b.cols * BAY) / 2;
      const d = (b.rows * BAY) / 2;
      const lift = lifted.has(b.id) ? LIFT : 0;
      const floor = blockFloor(b) + lift;
      const top = floor + blockHeight(b);
      const x0 = c.x - w;
      // The section plane cuts the page's piece away east of it.
      const cutting =
        cut !== null && b.id === board.focus && cut > x0 && cut < c.x + w;
      const xEnd = c.x + w;
      const x1 = cutting ? cut : xEnd;
      const z0 = c.z - d;
      const z1 = c.z + d;
      // What the cut took away, in hidden line: the drawing's dashes.
      const ghost: string[] = [];
      const pinAt = project({ x: c.x, y: top + 0.12, z: c.z });
      const lines: string[] = [];
      const seg = (a: V3, z: V3) => {
        const p = project(a);
        const q = project(z);
        return `M${f(p.x)} ${f(p.y)}L${f(q.x)} ${f(q.y)}`;
      };
      if (!standing(b)) {
        return {
          id: b.id,
          material: b.material,
          faces: [],
          lines: [],
          ghost: outline(x0, xEnd, floor, top, z0, z1).join(""),
          cut: null,
          pin: { x: pinAt.x, y: pinAt.y },
          planned: true,
          ghosted: isGhost(b),
        };
      }
      if (b.material === "wood") {
        // The frame: columns on the bay grid, a slab at every storey, the top left open.
        for (let i = 0; i <= b.cols; i++)
          for (let j = 0; j <= b.rows; j++) {
            const x = x0 + i * BAY;
            const z = z0 + j * BAY;
            if (x > x1 + 1e-6) continue;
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
        let sheet: { points: string; lines: string; open: boolean } | null =
          null;
        if (cutting) {
          ghost.push(...outline(x1, xEnd, floor, top, z0, z1));
          // The plane through the frame: a sheet, the slabs' end grain on it.
          const slabs: string[] = [];
          for (let s = 0; s < b.storeys; s++) {
            const y = floor + s * STOREY + 0.015;
            slabs.push(seg({ x: x1, y, z: z0 }, { x: x1, y, z: z1 }));
          }
          sheet = {
            points: poly([
              { x: x1, y: floor, z: z0 },
              { x: x1, y: floor, z: z1 },
              { x: x1, y: top, z: z1 },
              { x: x1, y: top, z: z0 },
            ]),
            lines: slabs.join(""),
            open: true,
          };
        }
        return {
          id: b.id,
          material: b.material,
          faces: [],
          lines,
          ghost: ghost.join(""),
          cut: sheet,
          pin: { x: pinAt.x, y: pinAt.y },
          planned: false,
          ghosted: isGhost(b),
        };
      }
      const sides = box(x0, x1, floor, top, z0, z1);
      let cutFace: { points: string; lines: string } | null = null;
      for (const { normal, at, face } of sides) {
        if (normal.y) continue;
        const [a, bb] = [at[0], at[1]];
        if (!a || !bb) continue;
        const storeyLines: string[] = [];
        for (let s = 1; s < b.storeys; s++) {
          const y = floor + s * STOREY;
          storeyLines.push(seg({ ...a, y }, { ...bb, y }));
        }
        if (cutting && normal.x === 1) {
          // The cut face: its storeys and its bay rows, drawn over a hatch.
          for (let r = 1; r < b.rows; r++) {
            const z = z0 + r * BAY;
            storeyLines.push(seg({ x: x1, y: floor, z }, { x: x1, y: top, z }));
          }
          cutFace = { points: face.points, lines: storeyLines.join("") };
        } else {
          lines.push(...storeyLines);
        }
      }
      if (cutting) ghost.push(...outline(x1, xEnd, floor, top, z0, z1));
      return {
        id: b.id,
        material: b.material,
        faces: sides
          .filter((s) => !(cutting && s.normal.x === 1))
          .map((s) => s.face),
        lines,
        ghost: ghost.join(""),
        cut: cutFace,
        pin: { x: pinAt.x, y: pinAt.y },
        planned: false,
        ghosted: isGhost(b),
      };
    });

  // Trees and the scale figure, placed as the scene places them.
  const { trees: planted, rest } = treesOf(board, bare);
  const trees = planted
    .map((t) => {
      const foot = project({ x: t.x, y: CARD, z: t.z });
      const top = project({ x: t.x, y: CARD + t.h, z: t.z });
      const crown = project({ x: t.x, y: CARD + t.h + 0.06, z: t.z });
      const edge = project({ x: t.x + 0.12, y: CARD + t.h + 0.06, z: t.z });
      return {
        depth: foot.depth,
        stem: `M${f(foot.x)} ${f(foot.y)}L${f(top.x)} ${f(top.y)}`,
        x: crown.x,
        y: crown.y,
        r: Math.hypot(edge.x - crown.x, edge.y - crown.y),
      };
    })
    .sort((a, b) => b.depth - a.depth)
    .map(({ stem, x, y, r }) => ({ stem, x, y, r }));
  const stand = figureAt(board, rest);
  const silhouette = [
    ...FIGURE_HALF.map(([x, y]): readonly [number, number] => [-x, y]),
    ...[...FIGURE_HALF].reverse(),
  ];
  const figurePoints = silhouette
    .map(([x, y]) => project({ x: stand.x + x, y: CARD + y, z: stand.z }))
    .map((p) => `${f(p.x)},${f(p.y)}`)
    .join(" ");
  const headAt = project({ x: stand.x, y: CARD + FIGURE_HEAD.y, z: stand.z });
  const headEdge = project({
    x: stand.x + FIGURE_HEAD.r,
    y: CARD + FIGURE_HEAD.y,
    z: stand.z,
  });
  const figure = {
    body: figurePoints,
    head: {
      x: headAt.x,
      y: headAt.y,
      r: Math.hypot(headEdge.x - headAt.x, headEdge.y - headAt.y),
    },
  };

  // The section's labels, where the scene pins them on the cut face.
  const focus = board.blocks.find((b) => b.id === board.focus);
  let cutMarks: Drawing["cutMarks"] = null;
  if (focus && cut !== null) {
    const c = blockCenter(focus, site);
    const d = (focus.rows * BAY) / 2;
    const floor = blockFloor(focus);
    cutMarks = {
      storeys: Array.from({ length: focus.storeys }, (_, k) => {
        const p = project({
          x: cut,
          y: floor + (k + 0.5) * STOREY,
          z: c.z + d,
        });
        return { x: p.x, y: p.y };
      }),
      top: (() => {
        const p = project({
          x: cut,
          y: floor + blockHeight(focus) + 0.04,
          z: c.z,
        });
        return { x: p.x, y: p.y };
      })(),
    };
  }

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
    base,
    centre: { x: mid.x, y: mid.y, rx, ry },
    trees,
    figure,
    cutMarks,
  };
}
