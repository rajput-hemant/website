import { buildMobile, type Mobile } from "./balance";
import {
  mobileElements,
  plausibleYear,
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

export function tags(model: MobileModel): Tag[] {
  return placeTags(model.elements, model.mobile, model.rig, model.frame);
}

/**
 * What a page tells the scene (`data-scene-board`): every element's source
 * in catalogue order, and the one to face the viewer (-1 for none).
 */
export type Board = { sources: ElementSource[]; facing: number };

type Encoded = { e: [string, string, number | null][]; f: number };

export function encodeBoard(
  sources: readonly ElementSource[],
  facing = -1
): string {
  const value: Encoded = {
    e: sources.map((s) => [s.slug, s.status, plausibleYear(s.year)]),
    f: facing,
  };
  return JSON.stringify(value);
}

const isRow = (row: unknown): row is [string, string, number | null] =>
  Array.isArray(row) &&
  typeof row[0] === "string" &&
  typeof row[1] === "string" &&
  (row[2] === null || typeof row[2] === "number");

/** Reads a board back; anything malformed reads as an empty mobile. */
export function decodeBoard(board: string | null): Board {
  if (!board) return { sources: [], facing: -1 };
  let parsed: unknown;
  try {
    parsed = JSON.parse(board);
  } catch {
    return { sources: [], facing: -1 };
  }
  if (typeof parsed !== "object" || parsed === null) {
    return { sources: [], facing: -1 };
  }
  const rows: unknown = Reflect.get(parsed, "e");
  const facing: unknown = Reflect.get(parsed, "f");
  const sources = Array.isArray(rows)
    ? rows.filter(isRow).map(([slug, status, year]) => ({
        slug,
        name: "",
        status,
        year,
      }))
    : [];
  return {
    sources,
    facing:
      typeof facing === "number" &&
      Number.isInteger(facing) &&
      facing < sources.length
        ? facing
        : -1,
  };
}

/** The element a scene item names: `el:<index>`. */
export const elementItem = (index: number) => `el:${index}`;

export function itemElement(item: string | null): number {
  if (!item?.startsWith("el:")) return -1;
  const n = Number(item.slice(3));
  return Number.isInteger(n) && n >= 0 ? n : -1;
}
