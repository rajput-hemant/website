import type { Mobile } from "./balance";
import type { MobileElement } from "./elements";
import { project, type Frame } from "./frame";
import { armPoint, type Rig } from "./rig";

/**
 * Label size as a share of the frame's width: the CSS sets the same
 * `font-size` in container units (styles.css `.eq-tag`), so a layout made
 * here holds at any frame size.
 */
export const TAG_EM = 0.026;
/** Average advance of the label face, in ems, and the box's padding. */
const ADVANCE = 0.58;
const PAD = 0.9;
const LINE = 1.45;
/** Keep labels this far inside the frame's edge. */
const INSET = 0.025;
const GAP = 0.012;
/** Another sheet this much nearer a label's middle than its own claims it. */
const MISREAD = 0.5;

export type Box = { left: number; top: number; right: number; bottom: number };

export type Tag = {
  element: number;
  /** The figure, `01`, always shown; the name only when it fits. */
  figure: string;
  name: string | null;
  /** Top-left corner, as a share of the frame (u across, v down). */
  u: number;
  v: number;
  /** Where its sheet hangs at rest, so the scene can move the tag with it. */
  anchorU: number;
  anchorV: number;
};

export const figureOf = (index: number) => String(index + 1).padStart(2, "0");

/**
 * The clear distance between two boxes, in frame widths (v is a share of
 * the height, so it is scaled by 1/aspect). 0 when they touch or overlap.
 */
function gap(a: Box, b: Box, aspect: number): number {
  const du = Math.max(0, a.left - b.right, b.left - a.right);
  const dv = Math.max(0, a.top - b.bottom, b.top - a.bottom) / aspect;
  return Math.hypot(du, dv);
}

const overlaps = (a: Box, b: Box) =>
  a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;

/** The box each sheet can occupy, turning freely on its wire. */
export function sheetBoxes(
  mobile: Mobile,
  rig: Rig,
  frame: Frame
): (Box | null)[] {
  const a = { u: 0, v: 0 };
  const b = { u: 0, v: 0 };
  return mobile.leafOf.map((leaf) => {
    const node = mobile.nodes[leaf];
    if (!node) return null;
    const x = rig.hole[leaf * 3] ?? 0;
    const y = rig.hole[leaf * 3 + 1] ?? 0;
    const z = rig.hole[leaf * 3 + 2] ?? 0;
    // Nearest the camera is the widest it can look.
    project(frame, x - node.reach, y, z + node.reach, a);
    project(frame, x + node.reach, y - node.depth, z + node.reach, b);
    return { left: a.u, top: a.v, right: b.u, bottom: b.v };
  });
}

/**
 * The box each sheet actually covers: its outline at rest, together with
 * the same outline turned square to the viewer (where a selected sheet
 * ends up). Labels sit against these, so a name stays beside its sheet
 * rather than beside the whole circle the sheet could sweep.
 */
export function faceBoxes(
  elements: readonly MobileElement[],
  mobile: Mobile,
  rig: Rig,
  frame: Frame
): (Box | null)[] {
  const p = { u: 0, v: 0 };
  return elements.map((el) => {
    const leaf = mobile.leafOf[el.index] ?? -1;
    if (leaf < 0 || !mobile.nodes[leaf]) return null;
    const hx = rig.hole[leaf * 3] ?? 0;
    const hy = rig.hole[leaf * 3 + 1] ?? 0;
    const hz = rig.hole[leaf * 3 + 2] ?? 0;
    const m = (k: number, fallback: number) =>
      rig.body[leaf * 9 + k] ?? fallback;
    const box: Box = { left: 1, top: 1, right: 0, bottom: 0 };
    const add = (x: number, y: number, z: number) => {
      project(frame, x, y, z, p);
      box.left = Math.min(box.left, p.u);
      box.right = Math.max(box.right, p.u);
      box.top = Math.min(box.top, p.v);
      box.bottom = Math.max(box.bottom, p.v);
    };
    for (let k = 0; k * 2 < el.outline.length; k++) {
      const lx = el.outline[k * 2] ?? 0;
      const ly = el.outline[k * 2 + 1] ?? 0;
      add(
        hx + m(0, 1) * lx + m(3, 0) * ly,
        hy + m(1, 0) * lx + m(4, 1) * ly,
        hz + m(2, 0) * lx + m(5, 0) * ly
      );
      add(hx + lx, hy + ly, hz);
    }
    return box;
  });
}

/** Thin boxes round every wire and arm, so no label sits across one. */
export function rodBoxes(mobile: Mobile, rig: Rig, frame: Frame): Box[] {
  const a = { u: 0, v: 0 };
  const b = { u: 0, v: 0 };
  const pad = 0.006;
  const box = (): Box => ({
    left: Math.min(a.u, b.u) - pad,
    top: Math.min(a.v, b.v) - pad,
    right: Math.max(a.u, b.u) + pad,
    bottom: Math.max(a.v, b.v) + pad,
  });
  const w = { x: 0, y: 0, z: 0 };
  const out: Box[] = [];
  for (let i = 0; i < rig.count; i++) {
    const node = mobile.nodes[i];
    if (!node) continue;
    const hx = rig.hole[i * 3] ?? 0;
    const hy = rig.hole[i * 3 + 1] ?? 0;
    const hz = rig.hole[i * 3 + 2] ?? 0;
    const top = node.parent < 0 ? hy + 100 : (rig.anchor[i * 3 + 1] ?? 0);
    project(frame, rig.anchor[i * 3] ?? 0, top, rig.anchor[i * 3 + 2] ?? 0, a);
    project(frame, hx, hy, hz, b);
    out.push(box());
    if (node.kind === "arm") {
      armPoint(rig, i, -node.left, w);
      project(frame, w.x, w.y, w.z, a);
      armPoint(rig, i, node.right, w);
      project(frame, w.x, w.y, w.z, b);
      const span = box();
      // The pivot rides above the drooping ends.
      armPoint(rig, i, 0, w);
      project(frame, w.x, w.y, w.z, a);
      span.top = Math.min(span.top, a.v - pad);
      out.push(span);
    }
  }
  return out;
}

/**
 * Places one label per sheet inside the frame, clear of every sheet, wire
 * and arm and of each other, and nearer its own sheet than any other: tried
 * beside, below and above its own sheet, first with the project's name, then
 * with the figure alone, and left out when neither fits. Greedy in catalogue order, so the same data always lays out the
 * same way.
 */
export function placeTags(
  elements: readonly MobileElement[],
  mobile: Mobile,
  rig: Rig,
  frame: Frame,
  /** Label size as a share of the frame's width; wide frames cap it in CSS. */
  em = TAG_EM
): Tag[] {
  const boxes = faceBoxes(elements, mobile, rig, frame);
  const sheets = [
    ...boxes.filter((box): box is Box => box !== null),
    ...rodBoxes(mobile, rig, frame),
  ];
  const placed: Box[] = [];
  const emU = em;
  const emV = em * frame.aspect;
  const anchor = { u: 0, v: 0 };
  const tags: Tag[] = [];

  for (const el of elements) {
    const box = boxes[el.index];
    const leaf = mobile.leafOf[el.index] ?? -1;
    if (!box || leaf < 0) continue;
    project(
      frame,
      rig.hole[leaf * 3] ?? 0,
      rig.hole[leaf * 3 + 1] ?? 0,
      rig.hole[leaf * 3 + 2] ?? 0,
      anchor
    );
    const figure = figureOf(el.index);
    const name = el.name.trim();
    const texts: (string | null)[] = name ? [name, null] : [null];
    const midV = (box.top + box.bottom) / 2;
    const midU = (box.left + box.right) / 2;
    let best: { tag: Tag; box: Box; cost: number } | null = null;

    for (const text of texts) {
      const chars = figure.length + (text ? text.length + 1 : 0);
      const w = (chars * ADVANCE + PAD) * emU;
      const h = LINE * emV;
      const spots = [
        { u: box.right + GAP, v: midV - h / 2 },
        { u: box.left - GAP - w, v: midV - h / 2 },
        { u: box.right + GAP, v: box.top },
        { u: box.left - GAP - w, v: box.top },
        { u: box.right + GAP, v: box.bottom - h },
        { u: box.left - GAP - w, v: box.bottom - h },
        { u: midU - w / 2, v: box.bottom + GAP },
        { u: midU - w / 2, v: box.top - GAP - h },
      ];
      for (const spot of spots) {
        const rect = {
          left: spot.u,
          top: spot.v,
          right: spot.u + w,
          bottom: spot.v + h,
        };
        const inside =
          rect.left >= INSET &&
          rect.right <= 1 - INSET &&
          rect.top >= INSET &&
          rect.bottom <= 1 - INSET;
        if (!inside) continue;
        // A label reads as belonging to the sheet nearest its middle, so a
        // spot whose middle sits clearly nearer another sheet (half the
        // distance or less) would name the wrong one.
        const cu = (rect.left + rect.right) / 2;
        const cv = (rect.top + rect.bottom) / 2;
        const mid = { left: cu, top: cv, right: cu, bottom: cv };
        const own = gap(mid, box, frame.aspect);
        const misread = boxes.some(
          (other, k) =>
            other !== null &&
            k !== el.index &&
            gap(mid, other, frame.aspect) < own * MISREAD
        );
        if (misread) continue;
        let cost = 0;
        for (const other of sheets) if (overlaps(rect, other)) cost++;
        for (const other of placed) if (overlaps(rect, other)) cost += 4;
        if (cost === 0) {
          best = {
            tag: {
              element: el.index,
              figure,
              name: text,
              u: spot.u,
              v: spot.v,
              anchorU: anchor.u,
              anchorV: anchor.v,
            },
            box: rect,
            cost,
          };
          break;
        }
        if (!best || cost < best.cost) {
          best = {
            tag: {
              element: el.index,
              figure,
              name: text,
              u: spot.u,
              v: spot.v,
              anchorU: anchor.u,
              anchorV: anchor.v,
            },
            box: rect,
            cost,
          };
        }
      }
      if (best?.cost === 0) break;
    }
    // No clear spot: the sheet goes unlabelled here (the key below the
    // frame still names it), rather than a label crossing another.
    if (!best || best.cost > 0) continue;
    placed.push(best.box);
    tags.push(best.tag);
  }
  return tags;
}
