import { isRouteIn } from "@/lib/scene/routes";

import { jewelling, PALLET_STONES } from "../movement";

/**
 * The movement's route states. No three.js here, so the poster and the
 * loader read the same numbers the scene uses.
 */
export type SceneRoute =
  "home" | "projects" | "project" | "about" | "now" | "notfound";

export type Pose = {
  /** Turn of the whole movement about its arbor, radians. */
  turn: number;
  /** Tilt of the caseback towards the viewer, radians. */
  tilt: number;
  /** Whether the balance beats on arrival; a stopped movement rests. */
  running: boolean;
  /** The label under the caseback. */
  caption: string;
  /** A loupe follows a mouse over the case (a project page). */
  loupe?: boolean;
  /** The camera closes in on one part, seen square on (the rate log's balance). */
  close?: "balance";
};

/** The loupe on a project page: its diameter in CSS px, and its power. */
export const LOUPE_PX = 150;
export const LOUPE_ZOOM = 2.6;

export const poses: Record<SceneRoute, Pose> = {
  home: { turn: 0, tilt: 0.26, running: true, caption: "Calibre" },
  projects: { turn: 0.5, tilt: 0.3, running: true, caption: "Every jewel" },
  project: {
    turn: -0.35,
    tilt: 0.42,
    running: true,
    caption: "Its jewel",
    loupe: true,
  },
  about: { turn: 0.9, tilt: 0.26, running: true, caption: "On the bench" },
  now: {
    turn: 0,
    tilt: 0,
    running: true,
    caption: "The balance",
    close: "balance",
  },
  notfound: { turn: -0.8, tilt: 0.3, running: false, caption: "Stopped" },
};

export const isSceneRoute = (route: string): route is SceneRoute =>
  isRouteIn(poses, route);

/** The shared store holds any edition's route; this narrows it to ours. */
export const poseFor = (route: string): Pose =>
  isSceneRoute(route) ? poses[route] : poses.home;

/**
 * What the movement shows on this page, carried as `data-scene-board`:
 *
 * - `jewels`: how many (the project count), and `lit`: which one is lit,
 *   from 1, or 0 for none;
 * - `dial`: how many jewels the register's crown has turned the movement
 *   on (the index ring), 0 by default;
 * - `open`: a bitmask of the bridges lifted off on a project page, bridge
 *   I in bit 0;
 * - `focus`: whether the camera closes in on the lit jewel (a project page).
 *
 * `9:3` is the plain form; `9:3:d2:o5:f` the full one.
 */
export type Board = {
  jewels: number;
  lit: number;
  dial?: number;
  open?: number;
  focus?: boolean;
};

export function encodeBoard(board: Board): string {
  let out = `${board.jewels}:${board.lit}`;
  if (board.dial) out += `:d${board.dial}`;
  if (board.open) out += `:o${board.open}`;
  if (board.focus) out += ":f";
  return out;
}

const BOARD = /^(\d{1,3}):(\d{1,3})(?::d(\d{1,3}))?(?::o(\d{1,2}))?(:f)?$/;

/** Reads a board back; anything malformed shows a plain movement. */
export function parseBoard(value: string | null): Required<Board> {
  const match = BOARD.exec(value ?? "");
  const jewels = Number(match?.[1] ?? PALLET_STONES);
  const lit = Number(match?.[2] ?? 0);
  const dial = Number(match?.[3] ?? 0);
  return {
    jewels,
    lit: lit <= jewels ? lit : 0,
    dial: dial < Math.max(1, jewels) ? dial : 0,
    open: Number(match?.[4] ?? 0) & BRIDGE_MASK,
    focus: match?.[5] === ":f",
  };
}

/** The movement has three bridges, so three bits of `open`. */
export const BRIDGES = 3;
const BRIDGE_MASK = (1 << BRIDGES) - 1;

/** Whether bridge `i` (from 0) is lifted in `open`. */
export const bridgeOpen = (open: number, i: number) => (open & (1 << i)) !== 0;

/** The `open` mask with bridge `i` set lifted or not. */
export const withBridge = (open: number, i: number, lifted: boolean) =>
  lifted ? open | (1 << i) : open & ~(1 << i);

/** A jewel card's `data-scene-item`, so pointing at the card lights its jewel. */
export const jewelItem = (n: number) => `jewel:${n}`;

/** The jewel to light: a hovered or focused card's, else the page's own. */
export function litJewel(
  board: Pick<Board, "jewels" | "lit">,
  hovered: string | null
): number {
  const n = Number(/^jewel:(\d{1,3})$/.exec(hovered ?? "")?.[1] ?? 0);
  return n >= 1 && n <= board.jewels ? n : board.lit;
}

export type Setting = {
  /** Jewel number, from 1. */
  n: number;
  x: number;
  y: number;
  /** In a chaton on the plate, or a stone on the pallet fork. */
  on: "chaton" | "pallet";
};

/**
 * How close a `close` pose comes: the share of the window's fit the camera
 * moves in, so the balance and its hairspring fill most of the window. The
 * poster's close view uses the same figure, so the two agree.
 */
export const CLOSE_ZOOM = 0.56;
/** The camera's distance as a share of the plate's edge-to-edge fit. */
export const FRAME = 0.9;

/*
 * Where the parts sit on the plate, in plate units (radius 1, +y up), shared
 * by the poster's drawing and the 3D scene so both show the same movement.
 */
type Part = { x: number; y: number; r: number };

export const LAYOUT: {
  centre: Part;
  third: Part;
  fourth: Part;
  escape: Part;
  balance: Part;
  barrel: Part;
  fork: { x: number; y: number };
} = {
  centre: { x: 0, y: 0.06, r: 0.3 },
  third: { x: 0.4, y: 0.42, r: 0.22 },
  fourth: { x: 0.04, y: -0.4, r: 0.2 },
  escape: { x: 0.44, y: -0.12, r: 0.14 },
  balance: { x: -0.46, y: -0.32, r: 0.3 },
  barrel: { x: -0.4, y: 0.44, r: 0.32 },
  fork: { x: 0.2, y: -0.2 },
};

/** Chaton seats on the train's pivots, then round the rim, clockwise from twelve. */
function chatonSeats(count: number): { x: number; y: number }[] {
  const pivots = [
    LAYOUT.centre,
    LAYOUT.third,
    LAYOUT.fourth,
    LAYOUT.escape,
    LAYOUT.balance,
  ].map(({ x, y }) => ({ x, y }));
  const seats: { x: number; y: number }[] = pivots.slice(0, count);
  const rest = count - seats.length;
  for (let i = 0; i < rest; i++) {
    const a = Math.PI / 2 - (i / rest) * Math.PI * 2 - 0.2;
    seats.push({ x: Math.cos(a) * 0.8, y: Math.sin(a) * 0.8 });
  }
  return seats;
}

/** Every jewel's seat: chatons first, then the pallet stones. */
export function settings(jewels: number): Setting[] {
  const { chatons, pallet } = jewelling(jewels);
  const seats: Setting[] = chatonSeats(chatons).map((p, i) => ({
    n: i + 1,
    ...p,
    on: "chaton",
  }));
  for (let i = 0; i < pallet; i++) {
    seats.push({
      n: chatons + i + 1,
      x: LAYOUT.fork.x + (i === 0 ? -0.09 : 0.09),
      y: LAYOUT.fork.y - 0.02,
      on: "pallet",
    });
  }
  return seats;
}
