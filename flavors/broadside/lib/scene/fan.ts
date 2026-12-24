/**
 * The run (About): every plate of the edition as one stack of paper that
 * fans out like a hand of proofs as it is scrolled into view, the plate
 * pointed at lifting out of the fan. Plain numbers here, in world units
 * (the sheet is SHEET_W by SHEET_H), so the 3D stack, its SVG poster and
 * the tests place every plate the same way. No three.js, no DOM.
 */
import { SHEET_H, SHEET_W } from "./sheet";

/** The most plates the run holds; the catalogue is well under it. */
export const STACK_MAX = 12;
/** The widest the fan opens, either side of upright, radians (38 degrees). */
export const FAN_SPREAD = (38 * Math.PI) / 180;
/** The pivot sits this far below the foot of an upright plate. */
export const FAN_PIVOT = 0.32;
/** How far a picked plate slides out of the fan, along its own height. */
export const FAN_LIFT = 0.34;
/** How far a picked plate comes forward, over the rest of the stack. */
export const FAN_LIFT_Z = 0.16;
/** The air kept round the fan in its slot, as a scale on the box it can reach. */
export const FAN_AIR = 1.04;
/** The paper's thickness in the stack. */
export const FAN_GAP_Z = 0.012;
/**
 * Where on the slot's scroll (0 as its top enters the viewport's foot, 1
 * as its foot leaves the head) the fan starts to open and is fully open.
 * The poster's CSS view timeline uses the same range (`cover 12% cover 48%`).
 */
export const FAN_FROM = 0.12;
export const FAN_TO = 0.48;

/** The fan's opening for a scroll progress through its slot, 0..1. */
export function fanOpening(progress: number): number {
  const t = (progress - FAN_FROM) / (FAN_TO - FAN_FROM);
  return Math.min(1, Math.max(0, t));
}

/**
 * The plate's turn at full opening, counter-clockwise: the first plate
 * leans furthest left (+spread), the last furthest right (-spread).
 */
export function fanAngle(i: number, n: number): number {
  if (n < 2) return 0;
  return FAN_SPREAD - (2 * FAN_SPREAD * i) / (n - 1);
}

export type FanPlace = { x: number; y: number; z: number; angle: number };

/**
 * Where plate `i` of `n` sits: its centre and its turn about the pivot, for
 * an opening `open` (0 squared, 1 fanned) and a lift `lift` (0..1). Later
 * plates lie over earlier ones, so each shows its left edge, where its
 * title and number are printed. Writes into `out`.
 */
export function fanPlace(
  i: number,
  n: number,
  open: number,
  lift: number,
  out: FanPlace
): FanPlace {
  const angle = fanAngle(i, n) * open;
  // Measured from the pivot, up the plate's own centre line.
  const reach = FAN_PIVOT + SHEET_H / 2 + FAN_LIFT * lift;
  out.angle = angle;
  out.x = -Math.sin(angle) * reach;
  out.y = Math.cos(angle) * reach;
  out.z = i * FAN_GAP_Z + FAN_LIFT_Z * lift;
  return out;
}

/**
 * The order plate `i` of `n` is painted in, lifted `lift` (0..1): later
 * plates over earlier ones, and a lifting plate climbs past the plates
 * after it until, fully up, it is over all of them. The stack paints in
 * this order rather than by depth, so sheets a hair apart never fight.
 */
export function fanLayer(i: number, n: number, lift: number): number {
  return i + Math.min(1, Math.max(0, lift)) * Math.max(1, n);
}

export type FanBounds = {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
};

/**
 * The box every plate can reach, squared or fanned, lifted or not, measured
 * from the pivot: what the camera frames and the poster's viewBox shows.
 */
export function fanBounds(n: number): FanBounds {
  const box: FanBounds = { minX: 0, maxX: 0, minY: 0, maxY: 0 };
  const place: FanPlace = { x: 0, y: 0, z: 0, angle: 0 };
  let first = true;
  const count = Math.max(1, n);
  for (let i = 0; i < count; i++) {
    for (const open of [0, 1]) {
      for (const lift of [0, 1]) {
        fanPlace(i, count, open, lift, place);
        const c = Math.cos(place.angle);
        const s = Math.sin(place.angle);
        for (const [dx, dy] of CORNERS) {
          const lx = (dx * SHEET_W) / 2;
          const ly = (dy * SHEET_H) / 2;
          const x = place.x + lx * c - ly * s;
          const y = place.y + lx * s + ly * c;
          if (first || x < box.minX) box.minX = x;
          if (first || x > box.maxX) box.maxX = x;
          if (first || y < box.minY) box.minY = y;
          if (first || y > box.maxY) box.maxY = y;
          first = false;
        }
      }
    }
  }
  return box;
}

const CORNERS: readonly (readonly [number, number])[] = [
  [-1, -1],
  [1, -1],
  [1, 1],
  [-1, 1],
];

/**
 * The plate a pointer across the fan points at: the fan's plates run left
 * to right, so the pointer's position across the slot (-1..1) picks one.
 * None while the fan is still mostly closed.
 */
export function fanPick(px: number, n: number, open: number): number | null {
  if (n < 1 || open < 0.6) return null;
  const t = (Math.min(1, Math.max(-1, px)) + 1) / 2;
  return Math.min(n - 1, Math.max(0, Math.round(t * (n - 1))));
}

/** Plate `i`'s centre and turn, at rest or lifted, for `fanHit`: reused, never allocated per call. */
const hitPlace: FanPlace = { x: 0, y: 0, z: 0, angle: 0 };

/** Whether world point (x, y) lies on plate `i` of `n`, placed for `open` and `lift`. */
function onPlate(
  x: number,
  y: number,
  i: number,
  n: number,
  open: number,
  lift: number
): boolean {
  fanPlace(i, n, open, lift, hitPlace);
  const dx = x - hitPlace.x;
  const dy = y - hitPlace.y;
  const c = Math.cos(hitPlace.angle);
  const s = Math.sin(hitPlace.angle);
  // Into the plate's own frame: undo its turn.
  const lx = dx * c + dy * s;
  const ly = -dx * s + dy * c;
  return Math.abs(lx) <= SHEET_W / 2 && Math.abs(ly) <= SHEET_H / 2;
}

/**
 * The plate under a pointer at (`u`, `v`) across and down a fan's box (0..1
 * each), the box being `aspect` wide for 1 high and holding the fan's
 * reach (`fanBounds`, with `FAN_AIR`) fitted whole and centred, as the
 * poster's viewBox and the scene's camera both frame it. Plates are tested
 * at rest, topmost first (a later plate lies over an earlier one), so the
 * answer never depends on which plate is lifted and a pointer cannot make
 * two plates trade places. Past every plate at rest, the plate `lifted`
 * still answers where it has slid out, so the pointer can follow it up.
 * Null in the empty corners, and while the fan is mostly closed.
 */
export function fanHit(
  u: number,
  v: number,
  aspect: number,
  n: number,
  open: number,
  lifted: number | null = null
): number | null {
  if (n < 1 || open < 0.6 || !(aspect > 0)) return null;
  const box = fanBounds(n);
  const halfW = ((box.maxX - box.minX) / 2) * FAN_AIR;
  const halfH = ((box.maxY - box.minY) / 2) * FAN_AIR;
  // The fitted box's half size in the slot's own units (its height is 1).
  const scale = Math.max(halfW / aspect, halfH) * 2;
  const x = (box.minX + box.maxX) / 2 + (u - 0.5) * aspect * scale;
  const y = (box.minY + box.maxY) / 2 - (v - 0.5) * scale;
  for (let i = n - 1; i >= 0; i--) {
    if (onPlate(x, y, i, n, open, 0)) return i;
  }
  if (lifted !== null && lifted >= 0 && lifted < n) {
    if (onPlate(x, y, lifted, n, open, 1)) return lifted;
  }
  return null;
}
