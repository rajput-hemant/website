import type { Mobile } from "./balance";
import type { MobileElement, Paint } from "./elements";
import { onWall, project, type Frame } from "./frame";
import { armPoint, type Rig } from "./rig";

/** Segments along each bent arm. */
export const ARM_SEGMENTS = 10;

/** The drawing's size in user units; the frame's aspect sets the height. */
export const DRAWING_WIDTH = 500;

export type Rod = {
  kind: "wire" | "arm";
  points: string;
};

export type Sheet = {
  element: number;
  paint: Paint;
  d: string;
};

export type Elevation = {
  width: number;
  height: number;
  rods: Rod[];
  sheets: Sheet[];
  /** The whole mobile's shadow on the wall, one path. */
  shadow: string;
};

const fmt = (n: number) => (Math.round(n * 10) / 10).toString();

/**
 * The mobile drawn flat, exactly as the scene's camera sees it at rest:
 * the poster before WebGL, the whole picture without it, and the print.
 */
export function elevation(
  elements: readonly MobileElement[],
  mobile: Mobile,
  rig: Rig,
  frame: Frame
): Elevation {
  const width = DRAWING_WIDTH;
  const height = DRAWING_WIDTH / frame.aspect;
  const p = { u: 0, v: 0 };
  const w = { x: 0, y: 0, z: 0 };
  const at = (x: number, y: number, z: number) => {
    project(frame, x, y, z, p);
    return `${fmt(p.u * width)} ${fmt(p.v * height)}`;
  };
  const shade = (x: number, y: number, z: number) => {
    onWall(frame, x, y, z, w);
    return at(w.x, w.y, w.z);
  };

  const rods: Rod[] = [];
  const shadowParts: string[] = [];
  for (let i = 0; i < rig.count; i++) {
    const node = mobile.nodes[i];
    if (!node) continue;
    const hx = rig.hole[i * 3] ?? 0;
    const hy = rig.hole[i * 3 + 1] ?? 0;
    const hz = rig.hole[i * 3 + 2] ?? 0;
    const ax = rig.anchor[i * 3] ?? 0;
    // The top wire runs up out of the frame to its hook.
    const ay = node.parent < 0 ? hy + 100 : (rig.anchor[i * 3 + 1] ?? 0);
    const az = rig.anchor[i * 3 + 2] ?? 0;
    rods.push({ kind: "wire", points: `${at(ax, ay, az)} ${at(hx, hy, hz)}` });
    if (node.kind === "arm") {
      const pts: string[] = [];
      for (let k = 0; k <= ARM_SEGMENTS; k++) {
        armPoint(
          rig,
          i,
          -node.left + ((node.left + node.right) * k) / ARM_SEGMENTS,
          w
        );
        pts.push(at(w.x, w.y, w.z));
      }
      rods.push({ kind: "arm", points: pts.join(" ") });
    }
  }

  const sheets: Sheet[] = [];
  for (const el of elements) {
    const leaf = mobile.leafOf[el.index] ?? -1;
    if (leaf < 0) continue;
    const hx = rig.hole[leaf * 3] ?? 0;
    const hy = rig.hole[leaf * 3 + 1] ?? 0;
    const hz = rig.hole[leaf * 3 + 2] ?? 0;
    const o = leaf * 9;
    const xx = rig.body[o] ?? 1;
    const xy = rig.body[o + 1] ?? 0;
    const xz = rig.body[o + 2] ?? 0;
    const yx = rig.body[o + 3] ?? 0;
    const yy = rig.body[o + 4] ?? 1;
    const yz = rig.body[o + 5] ?? 0;
    const front: string[] = [];
    const back: string[] = [];
    for (let k = 0; k < el.outline.length; k += 2) {
      const lx = el.outline[k] ?? 0;
      const ly = el.outline[k + 1] ?? 0;
      const x = hx + xx * lx + yx * ly;
      const y = hy + xy * lx + yy * ly;
      const z = hz + xz * lx + yz * ly;
      front.push(at(x, y, z));
      back.push(shade(x, y, z));
    }
    sheets.push({
      element: el.index,
      paint: el.paint,
      d: `M${front.join("L")}Z`,
    });
    shadowParts.push(`M${back.join("L")}Z`);
  }

  return { width, height, rods, sheets, shadow: shadowParts.join("") };
}

/**
 * One sheet on its own, fitted into a `size` square with its hole at the
 * top: for keys, lists and the picker.
 */
export function specimenPath(outline: readonly number[], size: number): string {
  let minX = 0;
  let maxX = 0;
  let minY = 0;
  for (let k = 0; k < outline.length; k += 2) {
    minX = Math.min(minX, outline[k] ?? 0);
    maxX = Math.max(maxX, outline[k] ?? 0);
    minY = Math.min(minY, outline[k + 1] ?? 0);
  }
  const span = Math.max(maxX - minX, -minY, 1e-6);
  const scale = (size * 0.9) / span;
  const ox = size / 2 - ((minX + maxX) / 2) * scale;
  const oy = size / 2 + (minY / 2) * scale;
  const pts: string[] = [];
  for (let k = 0; k < outline.length; k += 2) {
    pts.push(
      `${fmt(ox + (outline[k] ?? 0) * scale)} ${fmt(oy - (outline[k + 1] ?? 0) * scale)}`
    );
  }
  return pts.length ? `M${pts.join("L")}Z` : "";
}
