import { buildMobile, type Mobile } from "./balance";
import {
  mobileElements,
  type ElementSource,
  type MobileElement,
} from "./elements";
import { elevation, type Elevation } from "./elevation";
import { fitFrame, FRAME_ASPECT, type Frame } from "./frame";
import { placeTags, type Tag } from "./labels";
import { createRig, pose, snap, type Rig } from "./rig";

export type MobileModel = {
  elements: MobileElement[];
  mobile: Mobile;
  /** At rest; the scene makes its own to move. */
  rig: Rig;
  frame: Frame;
};

/** Everything the poster, the labels and the scene share, from the data. */
export function mobileModel(
  sources: readonly ElementSource[],
  aspect = FRAME_ASPECT
): MobileModel {
  const elements = mobileElements(sources);
  const mobile = buildMobile(elements, { aspect });
  const rig = createRig(mobile);
  pose(rig, mobile);
  const frame = fitFrame(mobile, rig, aspect);
  return { elements, mobile, rig, frame };
}

/**
 * The elevation as it hangs at rest, or with element `facing` turned square
 * to the viewer, as the scene settles on a project's page. Only that sheet
 * turns about its own wire, so every hole (and every label) stays put.
 */
export function drawing(model: MobileModel, facing = -1): Elevation {
  const leaf = model.mobile.leafOf[facing] ?? -1;
  if (leaf < 0) {
    return elevation(model.elements, model.mobile, model.rig, model.frame);
  }
  const rig = createRig(model.mobile);
  rig.facing = leaf;
  snap(rig, model.mobile);
  pose(rig, model.mobile);
  return elevation(model.elements, model.mobile, rig, model.frame);
}

export function tags(model: MobileModel, em?: number): Tag[] {
  return placeTags(model.elements, model.mobile, model.rig, model.frame, em);
}

export * from "./board";
