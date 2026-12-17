import { TOP_DROP, type Mobile } from "./balance";
import type { Rig } from "./rig";

/** The frame the mobile hangs in, width over height, on every page and screen. */
export const FRAME_ASPECT = 5 / 6;
/** Vertical field of view, degrees: long, so the drawing stays near an elevation. */
export const FOV = 18;
/** Air left round the mobile, as a share of the frame. */
const MARGIN = 0.07;

/** The light: from high on the left, in front; shadows fall on the wall behind. */
export const LIGHT = { x: 0.17, y: -0.24, z: -1 };

export type Frame = {
  /** Camera position; it looks straight down -z at (cx, cy, 0). */
  cx: number;
  cy: number;
  distance: number;
  fov: number;
  aspect: number;
  /** tan(fov / 2). */
  tan: number;
  /** The wall the shadows fall on, z. */
  wall: number;
  /** The hook, above the frame's top edge. */
  hookY: number;
};

/**
 * Fits a camera to the mobile at rest. Every sheet is boxed by the disc it
 * sweeps turning on its wire, so a sheet turned to face the viewer still
 * fits, and the top wire runs out through the top edge to an unseen hook.
 */
export function fitFrame(mobile: Mobile, rig: Rig, aspect: number): Frame {
  const safeAspect = Number.isFinite(aspect) && aspect > 0 ? aspect : 1;
  const t = Math.tan((FOV * Math.PI) / 360);
  let minX = Number.POSITIVE_INFINITY;
  let maxX = Number.NEGATIVE_INFINITY;
  let minY = Number.POSITIVE_INFINITY;
  let maxY = Number.NEGATIVE_INFINITY;
  let maxZ = 0;
  let reach = 0;
  for (let i = 0; i < rig.count; i++) {
    const node = mobile.nodes[i];
    if (!node) continue;
    const x = rig.hole[i * 3] ?? 0;
    const y = rig.hole[i * 3 + 1] ?? 0;
    const z = rig.hole[i * 3 + 2] ?? 0;
    const r =
      node.kind === "leaf" ? node.reach : Math.max(node.left, node.right);
    const bottom = node.kind === "leaf" ? y - node.depth : y;
    minX = Math.min(minX, x - r);
    maxX = Math.max(maxX, x + r);
    minY = Math.min(minY, bottom);
    maxY = Math.max(maxY, y);
    maxZ = Math.max(maxZ, z + r);
    reach = Math.max(reach, Math.abs(z) + r);
  }
  if (!Number.isFinite(minX)) {
    return {
      cx: 0,
      cy: -1,
      distance: 1 / t,
      fov: FOV,
      aspect: safeAspect,
      tan: t,
      wall: -1,
      hookY: 0,
    };
  }
  // A little of the top wire shows above the top arm.
  maxY += TOP_DROP * 0.55;
  const halfW = (maxX - minX) / 2;
  const halfH = (maxY - minY) / 2;
  const half = Math.max(halfH, halfW / safeAspect);
  return {
    cx: (minX + maxX) / 2,
    cy: (minY + maxY) / 2,
    distance: maxZ + half / (t * (1 - 2 * MARGIN)),
    fov: FOV,
    aspect: safeAspect,
    tan: t,
    wall: -(reach + 0.35),
    hookY: 0,
  };
}

/** Writes the frame position (u right, v down, 0..1) of a world point into `out`. */
export function project(
  frame: Frame,
  x: number,
  y: number,
  z: number,
  out: { u: number; v: number }
) {
  const depth = Math.max(1e-3, frame.distance - z);
  out.u = 0.5 + (x - frame.cx) / (depth * frame.tan * frame.aspect) / 2;
  out.v = 0.5 - (y - frame.cy) / (depth * frame.tan) / 2;
}

/** Where the light carries a world point onto the wall, written into `out`. */
export function onWall(
  frame: Frame,
  x: number,
  y: number,
  z: number,
  out: { x: number; y: number; z: number }
) {
  const k = (frame.wall - z) / LIGHT.z;
  out.x = x + LIGHT.x * k;
  out.y = y + LIGHT.y * k;
  out.z = frame.wall;
}
