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

/** Which side of its sheet a label sits on; the edge nearest the sheet is anchored. */
export type TagSide = "right" | "left" | "below" | "above";

export type Tag = {
  element: number;
  /** The figure, `01`, always shown; the name only when it fits. */
  figure: string;
  name: string | null;
  /** Top-left corner of the label's estimated box, as a share of the frame (u across, v down). */
  u: number;
  v: number;
  /** The estimated box's size, same units. */
  w: number;
  h: number;
  /**
   * Where the label sits against its sheet. The edge facing the sheet is
   * the one pinned in CSS, so a face narrower than the estimate never
   * pulls the label away from its sheet.
   */
  side: TagSide;
  /**
   * A short leader line from that edge to the sheet's outline, as a vector
   * in frame units, when the label could not sit right against its sheet.
   */
  leader: { du: number; dv: number } | null;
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

/** The point on a label's box that faces its sheet (where a leader starts). */
export function tagAnchor(
  side: TagSide,
  rect: Box,
  out: { u: number; v: number }
) {
  const midU = (rect.left + rect.right) / 2;
  const midV = (rect.top + rect.bottom) / 2;
  out.u = side === "right" ? rect.left : side === "left" ? rect.right : midU;
  out.v = side === "below" ? rect.top : side === "above" ? rect.bottom : midV;
}

/** Each sheet's outline at rest, projected into the frame: u, v pairs. */
function restOutlines(
  elements: readonly MobileElement[],
  mobile: Mobile,
  rig: Rig,
  frame: Frame
): (Float64Array | null)[] {
  const p = { u: 0, v: 0 };
  return elements.map((el) => {
    const leaf = mobile.leafOf[el.index] ?? -1;
    if (leaf < 0 || !mobile.nodes[leaf]) return null;
    const hx = rig.hole[leaf * 3] ?? 0;
    const hy = rig.hole[leaf * 3 + 1] ?? 0;
    const hz = rig.hole[leaf * 3 + 2] ?? 0;
    const m = (k: number, fallback: number) =>
      rig.body[leaf * 9 + k] ?? fallback;
    const count = Math.floor(el.outline.length / 2);
    const out = new Float64Array(count * 2);
    for (let k = 0; k < count; k++) {
      const lx = el.outline[k * 2] ?? 0;
      const ly = el.outline[k * 2 + 1] ?? 0;
      project(
        frame,
        hx + m(0, 1) * lx + m(3, 0) * ly,
        hy + m(1, 0) * lx + m(4, 1) * ly,
        hz + m(2, 0) * lx + m(5, 0) * ly,
        p
      );
      out[k * 2] = p.u;
      out[k * 2 + 1] = p.v;
    }
    return out;
  });
}

/** The box each sheet covers at rest, as drawn: what a label sits against. */
export function restBoxes(
  elements: readonly MobileElement[],
  mobile: Mobile,
  rig: Rig,
  frame: Frame
): (Box | null)[] {
  return restOutlines(elements, mobile, rig, frame).map((o) =>
    o ? boxOf(o) : null
  );
}

function boxOf(points: Float64Array): Box {
  const box: Box = { left: 1, top: 1, right: 0, bottom: 0 };
  for (let k = 0; k * 2 < points.length; k++) {
    const u = points[k * 2] ?? 0;
    const v = points[k * 2 + 1] ?? 0;
    box.left = Math.min(box.left, u);
    box.right = Math.max(box.right, u);
    box.top = Math.min(box.top, v);
    box.bottom = Math.max(box.bottom, v);
  }
  return box;
}

/** Whether the segment from (u0, v0) to (u1, v1) crosses the box. */
export function segmentHitsBox(
  u0: number,
  v0: number,
  u1: number,
  v1: number,
  box: Box
): boolean {
  // Liang-Barsky clipping against the box.
  let t0 = 0;
  let t1 = 1;
  const du = u1 - u0;
  const dv = v1 - v0;
  const edges: [number, number][] = [
    [-du, u0 - box.left],
    [du, box.right - u0],
    [-dv, v0 - box.top],
    [dv, box.bottom - v0],
  ];
  for (const [p, q] of edges) {
    if (p === 0) {
      if (q < 0) return false;
      continue;
    }
    const r = q / p;
    if (p < 0) {
      if (r > t1) return false;
      if (r > t0) t0 = r;
    } else {
      if (r < t0) return false;
      if (r < t1) t1 = r;
    }
  }
  return t0 < t1;
}

const cross = (
  a: number,
  b: number,
  c: number,
  d: number,
  e: number,
  f: number
) => (c - a) * (f - b) - (d - b) * (e - a);

/** Whether two segments cross. */
function segmentsCross(a: readonly number[], b: readonly number[]): boolean {
  const [a0 = 0, a1 = 0, a2 = 0, a3 = 0] = a;
  const [b0 = 0, b1 = 0, b2 = 0, b3 = 0] = b;
  const d1 = cross(b0, b1, b2, b3, a0, a1);
  const d2 = cross(b0, b1, b2, b3, a2, a3);
  const d3 = cross(a0, a1, a2, a3, b0, b1);
  const d4 = cross(a0, a1, a2, a3, b2, b3);
  return d1 * d2 < 0 && d3 * d4 < 0;
}

/** Shrinks a box by `k` on every side (never inside out). */
const inset = (box: Box, k: number): Box => {
  const du = Math.min(k, (box.right - box.left) / 2);
  const dv = Math.min(k, (box.bottom - box.top) / 2);
  return {
    left: box.left + du,
    top: box.top + dv,
    right: box.right - du,
    bottom: box.bottom - dv,
  };
};

/**
 * The names a crowded label may carry, cut from the project's own name,
 * longest first and each shorter than the name: its first word with its
 * bracketed aside ("JioSaavn API (Rust)" as "JioSaavn (Rust)"), then the
 * first word alone ("JioSaavn"), without a trailing domain ("example.dev"
 * as "example").
 */
export function shortNames(name: string): string[] {
  const full = name.trim();
  const aside = /\(([^)]+)\)/.exec(full)?.[1]?.trim() ?? "";
  const plain = full.replace(/\s*\([^)]*\)\s*/g, " ").trim();
  const word = (plain.split(/[\s/]+/)[0] ?? "").replace(/\.[a-z]{2,}$/i, "");
  const out: string[] = [];
  for (const cut of [aside && word ? `${word} (${aside})` : "", word]) {
    if (cut.length >= 2 && cut.length < full.length && !out.includes(cut)) {
      out.push(cut);
    }
  }
  return out;
}

/**
 * The cuts each of `names` may carry, from {@link shortNames}, keeping only
 * those that still name one project in the whole set: a cut another name
 * also yields, or that is another name in full, is dropped from both. So
 * "JioSaavn API" and "JioSaavn API (Rust)" never both read as "JioSaavn":
 * the first keeps its full name, the second may be "JioSaavn (Rust)". The
 * set is the whole collection, not the layout, so a sheet's possible names
 * are the same in every frame it hangs in.
 */
export function distinctShortNames(names: readonly string[]): string[][] {
  const cuts = names.map(shortNames);
  const fulls = new Set(names.map((n) => n.trim()));
  const seen = new Map<string, number>();
  for (const list of cuts) {
    for (const cut of list) seen.set(cut, (seen.get(cut) ?? 0) + 1);
  }
  return cuts.map((list) =>
    list.filter((cut) => seen.get(cut) === 1 && !fulls.has(cut))
  );
}

/**
 * A name of two or more words set on two lines (`\n` between them), broken
 * at the space that keeps the longer line shortest; "" for one word.
 */
export function wrapName(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length < 2) return "";
  let best = "";
  let widest = Number.POSITIVE_INFINITY;
  for (let k = 1; k < words.length; k++) {
    const a = words.slice(0, k).join(" ");
    const b = words.slice(k).join(" ");
    const w = Math.max(a.length, b.length);
    if (w < widest) {
      widest = w;
      best = `${a}\n${b}`;
    }
  }
  return best;
}

/** A label sits at most this many ems from its sheet before it needs a leader. */
export const NEAR_EMS = 1.2;
/** How far out, in ems, a label with a leader may go. */
const LEADER_EMS = [2.4, 3.6, 5, 7, 9.5];

/**
 * Places one label per sheet inside the frame, clear of every sheet, wire
 * and arm and of each other. A label sits right beside its sheet's outline
 * (within {@link NEAR_EMS} of it), and nearer its own sheet than any other.
 * Where that is not possible it moves out into free wall with a short
 * leader line back to its sheet, which also names the sheet unambiguously.
 * Names come first; a figure alone is the last resort; a label is left out
 * only when the frame has no free spot for it at all. Greedy in catalogue
 * order, in passes from the closest kind of spot outward, so the same data
 * always lays out the same way.
 */
export function placeTags(
  elements: readonly MobileElement[],
  mobile: Mobile,
  rig: Rig,
  frame: Frame,
  /** Label size as a share of the frame's width; wide frames cap it in CSS. */
  em = TAG_EM
): Tag[] {
  const reach = faceBoxes(elements, mobile, rig, frame);
  const outlines = restOutlines(elements, mobile, rig, frame);
  const rest = outlines.map((o) => (o ? boxOf(o) : null));
  const rods = rodBoxes(mobile, rig, frame);
  const placed: Box[] = [];
  const leaders: number[][] = [];
  const emU = em;
  const emV = em * frame.aspect;
  const anchor = { u: 0, v: 0 };
  const start = { u: 0, v: 0 };
  const done = new Map<number, Tag>();
  const cutsOf = distinctShortNames(elements.map((el) => el.name));

  /** Which name a pass sets: the full one, a cut of it (`shortNames`), or none. */
  type Pass = { name: "full" | "wrap" | 0 | 1 | null; leader: boolean };
  const passes: Pass[] = [
    { name: "full", leader: false },
    { name: "full", leader: true },
    { name: "wrap", leader: false },
    { name: "wrap", leader: true },
    { name: 0, leader: false },
    { name: 0, leader: true },
    { name: 1, leader: false },
    { name: 1, leader: true },
    { name: null, leader: false },
    { name: null, leader: true },
  ];

  for (const pass of passes) {
    for (const el of elements) {
      if (done.has(el.index)) continue;
      const own = rest[el.index];
      const points = outlines[el.index];
      const leaf = mobile.leafOf[el.index] ?? -1;
      if (!own || !points || leaf < 0) continue;
      const full = el.name.trim();
      const name =
        pass.name === null || pass.name === "full"
          ? full
          : pass.name === "wrap"
            ? wrapName(full)
            : (cutsOf[el.index]?.[pass.name] ?? "");
      if (pass.name !== null && !name) continue;
      project(
        frame,
        rig.hole[leaf * 3] ?? 0,
        rig.hole[leaf * 3 + 1] ?? 0,
        rig.hole[leaf * 3 + 2] ?? 0,
        anchor
      );
      const figure = figureOf(el.index);
      const text = pass.name !== null ? name : null;
      const lines = text ? text.split("\n") : [];
      const longest = Math.max(0, ...lines.map((line) => line.length));
      const chars = figure.length + (text ? longest + 1 : 0);
      const w = (chars * ADVANCE + PAD) * emU;
      const h = LINE * Math.max(1, lines.length) * emV;
      const midV = (own.top + own.bottom) / 2;
      const midU = (own.left + own.right) / 2;
      const reaches = pass.leader
        ? LEADER_EMS.map((k) => k * emU)
        : [GAP, GAP + 0.5 * emU, NEAR_EMS * emU];
      type Spot = { u: number; v: number; side: TagSide; d: number };
      const spots: Spot[] = [];
      for (const d of reaches) {
        const dv = d * frame.aspect;
        const rows = pass.leader
          ? [midV - h / 2, own.top - h, own.bottom]
          : [midV - h / 2, own.top, own.bottom - h, own.top - h / 2];
        for (const v of rows) {
          spots.push({ u: own.right + d, v, side: "right", d });
          spots.push({ u: own.left - d - w, v, side: "left", d });
        }
        const cols = pass.leader
          ? [midU - w / 2, own.left - w, own.right]
          : [midU - w / 2];
        for (const u of cols) {
          spots.push({ u, v: own.bottom + dv, side: "below", d });
          spots.push({ u, v: own.top - dv - h, side: "above", d });
        }
      }

      let best: { tag: Tag; box: Box; line: number[] | null } | null = null;
      for (const spot of spots) {
        const rect: Box = {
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
        if (overlaps(rect, own)) continue;
        if (placed.some((other) => overlaps(rect, other))) continue;
        if (rods.some((rod) => overlaps(rect, rod))) continue;
        if (
          reach.some(
            (other, k) =>
              other !== null && k !== el.index && overlaps(rect, other)
          )
        ) {
          continue;
        }
        let line: number[] | null = null;
        if (pass.leader) {
          // The leader runs from the label's near edge to the nearest point
          // of its sheet's outline, and crosses nothing on the way.
          tagAnchor(spot.side, rect, start);
          let nearest = Number.POSITIVE_INFINITY;
          let eu = midU;
          let ev = midV;
          for (let k = 0; k * 2 < points.length; k++) {
            const pu = points[k * 2] ?? 0;
            const pv = points[k * 2 + 1] ?? 0;
            const dist = Math.hypot(
              pu - start.u,
              (pv - start.v) / frame.aspect
            );
            if (dist < nearest) {
              nearest = dist;
              eu = pu;
              ev = pv;
            }
          }
          line = [start.u, start.v, eu, ev];
          const blocked =
            rest.some(
              (other, k) =>
                other !== null &&
                k !== el.index &&
                segmentHitsBox(start.u, start.v, eu, ev, inset(other, 0.004))
            ) ||
            placed.some((other) =>
              segmentHitsBox(start.u, start.v, eu, ev, other)
            ) ||
            leaders.some((other) =>
              segmentsCross(other, [start.u, start.v, eu, ev])
            );
          if (blocked) continue;
        } else {
          // A label reads as belonging to the sheet nearest its middle, so
          // a spot whose middle sits clearly nearer another sheet (half the
          // distance or less) would name the wrong one.
          const cu = (rect.left + rect.right) / 2;
          const cv = (rect.top + rect.bottom) / 2;
          const mid = { left: cu, top: cv, right: cu, bottom: cv };
          const mine = gap(mid, own, frame.aspect);
          const misread = rest.some(
            (other, k) =>
              other !== null &&
              k !== el.index &&
              gap(mid, other, frame.aspect) < mine * MISREAD
          );
          if (misread) continue;
        }
        // No earlier leader may run through this label.
        if (
          leaders.some((other) =>
            segmentHitsBox(
              other[0] ?? 0,
              other[1] ?? 0,
              other[2] ?? 0,
              other[3] ?? 0,
              rect
            )
          )
        ) {
          continue;
        }
        best = {
          tag: {
            element: el.index,
            figure,
            name: text,
            u: spot.u,
            v: spot.v,
            w,
            h,
            side: spot.side,
            leader: line
              ? {
                  du: (line[2] ?? 0) - (line[0] ?? 0),
                  dv: (line[3] ?? 0) - (line[1] ?? 0),
                }
              : null,
            anchorU: anchor.u,
            anchorV: anchor.v,
          },
          box: rect,
          line,
        };
        // Spots run nearest first: the first clear one wins.
        break;
      }
      if (!best) continue;
      placed.push(best.box);
      if (best.line) leaders.push(best.line);
      done.set(el.index, best.tag);
    }
  }
  return elements.flatMap((el) => {
    const tag = done.get(el.index);
    return tag ? [tag] : [];
  });
}
