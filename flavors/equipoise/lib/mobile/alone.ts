import { buildMobile } from "./balance";
import {
  mobileElements,
  type ElementSource,
  type MobileElement,
} from "./elements";
import { elevation, type Elevation } from "./elevation";
import { fitFrame, project } from "./frame";
import type { MobileModel } from "./model";
import { createRig, pose, snap, tipArms, type Rig } from "./rig";
import { OUTLINE_POINTS } from "./silhouette";

/**
 * One project hung alone, as its own page shows it: the sheet at one end
 * of an arm, and at the other a small cascade of weights, one per tool it
 * was made with. All the weights together are this share of the sheet,
 * shared evenly, so the arm balances with every tool on. Take one off and
 * the arm tips toward the sheet.
 */
export const WEIGHT_SHARE = 0.5;

/** The frame a sheet hangs alone in, width over height. */
export const ALONE_ASPECT = 4 / 5;

/** A disc of unit area, its hole at the top: the shape of a weight. */
const DISC: readonly number[] = (() => {
  const r = 1 / Math.sqrt(Math.PI);
  const out: number[] = [];
  for (let k = 0; k < OUTLINE_POINTS; k++) {
    // Counter-clockwise from the top, so the hole sits at (0, 0).
    const t = Math.PI / 2 + (k / OUTLINE_POINTS) * Math.PI * 2;
    out.push(Math.cos(t) * r, Math.sin(t) * r - r);
  }
  return out;
})();

/** The weights for a sheet: one per tool, numbered after the sheet. */
export function weightElements(
  sheet: MobileElement,
  tools: readonly string[]
): MobileElement[] {
  if (tools.length === 0) return [];
  const area = (sheet.area * WEIGHT_SHARE) / tools.length;
  const scale = Math.sqrt(area);
  const r = scale / Math.sqrt(Math.PI);
  return tools.map((tool, i): MobileElement => ({
    index: i + 1,
    slug: `${sheet.slug}:${i}`,
    name: tool,
    status: sheet.status,
    paint: "black",
    family: "disc",
    span: 0,
    area,
    year: sheet.year,
    outline: DISC.map((v) => v * scale),
    reach: r,
    depth: 2 * r,
  }));
}

/**
 * The model for a sheet hung alone: element 0 is the project, 1..n the
 * weights. `newest` is the collection's newest year, so the sheet is the
 * size it is in the whole mobile.
 */
export function aloneModel(
  source: ElementSource,
  newest: number | null,
  tools: readonly string[],
  aspect = ALONE_ASPECT
): MobileModel {
  const [found] = mobileElements([source], newest);
  const sheet: MobileElement = found ?? {
    index: 0,
    slug: source.slug,
    name: source.name,
    status: "unknown",
    paint: "white",
    family: "disc",
    span: 0,
    area: 1,
    year: null,
    outline: DISC,
    reach: 1 / Math.sqrt(Math.PI),
    depth: 2 / Math.sqrt(Math.PI),
  };
  const elements = [sheet, ...weightElements(sheet, tools)];
  const mobile = buildMobile(elements, { aspect });
  const rig = createRig(mobile);
  pose(rig, mobile);
  const frame = fitFrame(mobile, rig, aspect);
  // Room for the arm to tip without a sheet leaving the frame.
  frame.distance *= 1.12;
  return { elements, mobile, rig, frame };
}

/** Which elements still hang: all but the tools in `off` (indices into the tools). */
export const presentFor = (model: MobileModel, off: readonly number[]) => {
  const leafOn = new Uint8Array(model.mobile.nodes.length).fill(1);
  for (const tool of off) {
    const leaf = model.mobile.leafOf[tool + 1] ?? -1;
    if (leaf >= 0) leafOn[leaf] = 0;
  }
  return leafOn;
};

/** The top arm's resting tip in degrees, positive when the sheet's end goes down. */
export function tipDegrees(model: MobileModel, rig: Rig): number {
  const root = model.mobile.nodes[0];
  if (root?.kind !== "arm") return 0;
  // Pitch is positive when the left end goes down; the sheet may hang
  // either side, and with many tools it shares an end with a weight.
  let below = model.mobile.leafOf[0] ?? -1;
  while (below >= 0 && (model.mobile.nodes[below]?.parent ?? -1) > 0) {
    below = model.mobile.nodes[below]?.parent ?? -1;
  }
  const sheetSide = model.mobile.nodes[below]?.side ?? -1;
  const pitch = rig.restPitch[0] ?? 0;
  const degrees = (pitch * 180) / Math.PI;
  return sheetSide < 0 ? degrees : -degrees;
}

export type Tipped = {
  drawing: Elevation;
  /** Degrees the top arm rests at, toward the sheet. */
  tip: number;
  /** How far each element's hole moved from rest, as a share of the frame. */
  du: number[];
  dv: number[];
};

/**
 * The still picture with the tools in `off` taken off: the poster without
 * WebGL, and the tip for the caption. Taken-off weights are left out.
 */
export function tipped(model: MobileModel, off: readonly number[]): Tipped {
  const leafOn = presentFor(model, off);
  const rig = createRig(model.mobile);
  tipArms(rig, model.mobile, (leaf) => leafOn[leaf] === 1);
  snap(rig, model.mobile);
  pose(rig, model.mobile);
  const hanging = model.elements.filter(
    (el) => leafOn[model.mobile.leafOf[el.index] ?? -1] === 1
  );
  const at = { u: 0, v: 0 };
  const rest = { u: 0, v: 0 };
  const du: number[] = [];
  const dv: number[] = [];
  for (const el of model.elements) {
    const leaf = model.mobile.leafOf[el.index] ?? -1;
    const h = leaf * 3;
    project(
      model.frame,
      rig.hole[h] ?? 0,
      rig.hole[h + 1] ?? 0,
      rig.hole[h + 2] ?? 0,
      at
    );
    project(
      model.frame,
      model.rig.hole[h] ?? 0,
      model.rig.hole[h + 1] ?? 0,
      model.rig.hole[h + 2] ?? 0,
      rest
    );
    du.push(at.u - rest.u);
    dv.push(at.v - rest.v);
  }
  return {
    drawing: elevation(hanging, model.mobile, rig, model.frame),
    tip: tipDegrees(model, rig),
    du,
    dv,
  };
}
