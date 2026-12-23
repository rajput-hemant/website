/**
 * The floor plan in the visitor's leaflet: the four galleries on one axis
 * behind the foyer, and the rooms off it. Positions are in plan cells (a
 * 12 by 7 grid), so the leaflet lays them out with CSS grid and a test can
 * check that rooms never overlap and every page has a room.
 */
export type PlanRoom = {
  href: string;
  /** What the plan prints in the room. */
  name: string;
  numeral: string | null;
  col: number;
  row: number;
  cols: number;
  rows: number;
};

export const PLAN_COLS = 12;
export const PLAN_ROWS = 7;

export const planRooms: readonly PlanRoom[] = [
  { href: "/", name: "Foyer", numeral: null, col: 1, row: 1, cols: 2, rows: 4 },
  {
    href: "/projects",
    name: "Works",
    numeral: "I",
    col: 3,
    row: 1,
    cols: 3,
    rows: 4,
  },
  {
    href: "/work",
    name: "Experience",
    numeral: "II",
    col: 6,
    row: 1,
    cols: 3,
    rows: 4,
  },
  {
    href: "/lab",
    name: "Lab",
    numeral: "III",
    col: 9,
    row: 1,
    cols: 2,
    rows: 4,
  },
  {
    href: "/about",
    name: "About",
    numeral: "IV",
    col: 11,
    row: 1,
    cols: 2,
    rows: 4,
  },
  {
    href: "/now",
    name: "Now",
    numeral: null,
    col: 1,
    row: 5,
    cols: 4,
    rows: 3,
  },
  {
    href: "/ask",
    name: "Visitor book",
    numeral: null,
    col: 5,
    row: 5,
    cols: 4,
    rows: 3,
  },
  {
    href: "/resume",
    name: "Resume",
    numeral: null,
    col: 9,
    row: 5,
    cols: 4,
    rows: 3,
  },
];

/** The room a path stands in: its own, or its parent's (a work stands in Works). */
export function roomOf(pathname: string): PlanRoom | null {
  let best: PlanRoom | null = null;
  for (const room of planRooms) {
    const inside =
      room.href === "/"
        ? pathname === "/"
        : pathname === room.href || pathname.startsWith(`${room.href}/`);
    if (inside && (!best || room.href.length > best.href.length)) best = room;
  }
  return best;
}
