/**
 * The stage on /lab: a trial's slide under the objective, and the fine
 * focus racked through its depth. A slide has three planes that carry its
 * facts: the label written on its frosted end (title, number, year and
 * state), the specimen under the cover glass (its still, and what it
 * shows), and the note on its underside (how to handle it, and what it is
 * made with). The focus is a travel of 0 to 100 on the instrument's own
 * scale; a plane is sharp at its depth and dissolves the further the
 * focus is from it. Pure, so the range, the keys and the tests agree.
 */

export type PlaneId = "label" | "specimen" | "underside";

export type Plane = { id: PlaneId; depth: number; name: string };

/** The slide's planes, top to bottom, each at its depth on the focus travel. */
export const PLANES: readonly Plane[] = [
  { id: "label", depth: 14, name: "the label" },
  { id: "specimen", depth: 50, name: "the specimen" },
  { id: "underside", depth: 86, name: "the underside" },
];

export const FOCUS_MIN = 0;
export const FOCUS_MAX = 100;

/** Within this much of a plane's depth, the plane reads as in focus. */
export const DEPTH_OF_FIELD = 6;

/** The most blur a plane takes, in px, however far the focus is. */
const MAX_BLUR = 10;

export const clampFocus = (focus: number): number =>
  Number.isFinite(focus)
    ? Math.min(FOCUS_MAX, Math.max(FOCUS_MIN, focus))
    : (PLANES[1]?.depth ?? 50);

/** How a plane looks with the focus at `focus`: its blur in px and its opacity. */
export function planeLook(
  focus: number,
  depth: number
): { blur: number; opacity: number } {
  const off = Math.max(0, Math.abs(clampFocus(focus) - depth) - 1);
  return {
    blur: Math.min(MAX_BLUR, off * 0.42),
    opacity: Math.max(0.2, 1 - off / 30),
  };
}

/** The plane in focus at `focus`, or null between planes. */
export function planeInFocus(focus: number): Plane | null {
  const f = clampFocus(focus);
  return PLANES.find((p) => Math.abs(p.depth - f) <= DEPTH_OF_FIELD) ?? null;
}

/** The planes either side of `focus`, for the reading between them. */
export function planesAround(focus: number): [Plane | null, Plane | null] {
  const f = clampFocus(focus);
  let above: Plane | null = null;
  let below: Plane | null = null;
  for (const p of PLANES) {
    if (p.depth <= f) above = p;
    else if (!below) below = p;
  }
  return [above, below];
}

/**
 * The next plane's depth from `focus` (Page Down racks deeper, Page Up
 * back toward the label), held at the travel's end when there is none.
 */
export function nextPlane(focus: number, dir: 1 | -1): number {
  const f = clampFocus(focus);
  const depths = PLANES.map((p) => p.depth);
  if (dir > 0) return depths.find((d) => d > f + 0.5) ?? FOCUS_MAX;
  return [...depths].reverse().find((d) => d < f - 0.5) ?? FOCUS_MIN;
}

/** The range's spoken value: where the focus is and what is sharp there. */
export function sayFocus(focus: number): string {
  const f = Math.round(clampFocus(focus));
  const sharp = planeInFocus(f);
  if (sharp) return `${f} µm: ${sharp.name}, in focus`;
  const [above, below] = planesAround(f);
  if (above && below) return `${f} µm: between ${above.name} and ${below.name}`;
  if (below) return `${f} µm: above ${below.name}, nothing in focus`;
  if (above) return `${f} µm: below ${above.name}, nothing in focus`;
  return `${f} µm`;
}
