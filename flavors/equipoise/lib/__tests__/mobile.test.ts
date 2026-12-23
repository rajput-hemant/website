import { describe, expect, it } from "vitest";

import { projects } from "@/content/fallback";

import { collection } from "../collection";
import { buildMobile, pivot, torque, type Mobile } from "../mobile/balance";
import {
  mobileElements,
  plausibleYear,
  type ElementSource,
} from "../mobile/elements";
import { specimenPath } from "../mobile/elevation";
import { FRAME_ASPECT, project } from "../mobile/frame";
import {
  distinctShortNames,
  faceBoxes,
  NEAR_EMS,
  restBoxes,
  rodBoxes,
  segmentHitsBox,
  sheetBoxes,
  shortNames,
  tagAnchor,
  wrapName,
  type Tag,
} from "../mobile/labels";
import {
  decodeBoard,
  drawing,
  encodeBoard,
  itemElement,
  mobileModel,
  tags,
} from "../mobile/model";
import {
  advance,
  createRig,
  energy,
  grip,
  letGo,
  nudge,
  pose,
  snap,
  worldTurn,
} from "../mobile/rig";
import {
  OUTLINE_POINTS,
  polygonMoments,
  silhouette,
} from "../mobile/silhouette";

const many = (n: number): ElementSource[] =>
  Array.from({ length: n }, (_, i) => ({
    slug: `project-${i}`,
    name: `Project ${i}`,
    status: ["active", "maintained", "wip", "archived", "lost"][i % 5] ?? "",
    year: 2008 + (i % 17),
  }));

const odd: ElementSource[] = [
  { slug: "", name: "", status: "", year: null },
  { slug: "ñandú-🌵", name: "Ñandú 🌵", status: "retired", year: "MMXX" },
  { slug: "x", name: "X", status: "wip", year: 0 },
  { slug: "x", name: "Same slug", status: "active", year: "2021" },
  { slug: "y", name: "Y", status: "maintained", year: Number.NaN },
];

function everyArmBalanced(mobile: Mobile) {
  for (const node of mobile.nodes) {
    if (node.kind !== "arm") continue;
    expect(Math.abs(torque(node, mobile.nodes))).toBeLessThan(1e-9);
    expect(node.left).toBeGreaterThan(0);
    expect(node.right).toBeGreaterThan(0);
  }
}

describe("silhouette", () => {
  it("is deterministic per slug, unit area, and hangs plumb from its hole", () => {
    for (const slug of ["infinitunes", "", "ñandú-🌵", "a", "日本語"]) {
      const a = silhouette(slug);
      const b = silhouette(slug);
      expect(a).toEqual(b);
      expect(a.outline).toHaveLength(OUTLINE_POINTS * 2);
      const { area, cx } = polygonMoments(a.outline);
      expect(Math.abs(area)).toBeCloseTo(1, 6);
      // Centroid on the wire's axis, below the hole.
      expect(Math.abs(cx)).toBeLessThan(1e-9);
      expect(a.centroidDepth).toBeGreaterThan(0);
      for (const v of a.outline) expect(Number.isFinite(v)).toBe(true);
    }
  });

  it("cuts different shapes for different slugs", () => {
    const families = new Set(
      Array.from({ length: 40 }, (_, i) => silhouette(`s${i}`).family)
    );
    expect(families.size).toBeGreaterThanOrEqual(5);
  });
});

describe("elements", () => {
  it("colours by status and sizes by years in the collection", () => {
    const els = mobileElements([
      { slug: "a", name: "A", status: "active", year: 2020 },
      { slug: "b", name: "B", status: "archived", year: 2024 },
      { slug: "c", name: "C", status: "nonsense", year: "soon" },
    ]);
    expect(els.map((e) => e.paint)).toEqual(["red", "black", "white"]);
    expect(els[0]?.span).toBe(4);
    expect(els[1]?.span).toBe(0);
    expect(els[2]?.span).toBe(0);
    expect(els[0]?.area).toBeGreaterThan(els[1]?.area ?? 0);
    const { area } = polygonMoments(els[0]?.outline ?? []);
    expect(Math.abs(area)).toBeCloseTo(els[0]?.area ?? 0, 6);
  });

  it("reads only plausible years", () => {
    expect(plausibleYear(2022)).toBe(2022);
    expect(plausibleYear("2022")).toBe(2022);
    expect(plausibleYear("MMXX")).toBeNull();
    expect(plausibleYear(Number.NaN)).toBeNull();
    expect(plausibleYear(0)).toBeNull();
    expect(plausibleYear(null)).toBeNull();
  });
});

describe("balance", () => {
  it("puts the pivot where the torques cancel, rod included", () => {
    const { a, b } = pivot(3, 2, 1);
    expect(a + b).toBeCloseTo(3);
    const rod = 0.06 * 3;
    expect(2 * a - 1 * b - (rod * (b - a)) / 2).toBeCloseTo(0, 12);
    // Equal loads: the middle.
    expect(pivot(2, 1, 1).a).toBeCloseTo(1);
  });

  it.each([
    ["the fallback projects", projects],
    ["one project", projects.slice(0, 1)],
    ["two projects", projects.slice(0, 2)],
    ["forty projects", many(40)],
    ["odd data", odd],
  ])("balances every arm for %s", (_, sources) => {
    const els = mobileElements(sources);
    const mobile = buildMobile(els, { aspect: FRAME_ASPECT });
    everyArmBalanced(mobile);
    // Every element hangs exactly once.
    const leaves = mobile.nodes.filter((n) => n.kind === "leaf");
    expect(leaves).toHaveLength(els.length);
    expect(new Set(mobile.leafOf).size).toBe(els.length);
    // The tree is in order: parents before children.
    mobile.nodes.forEach((node, i) => expect(node.parent).toBeLessThan(i));
    // Subtree weights add up.
    for (const node of mobile.nodes) {
      if (node.kind !== "arm") continue;
      const l = mobile.nodes[node.leftChild]?.weight ?? 0;
      const r = mobile.nodes[node.rightChild]?.weight ?? 0;
      expect(node.weight).toBeCloseTo(l + r + 0.06 * (node.left + node.right));
    }
  });

  it("hangs nothing for an empty stack", () => {
    const mobile = buildMobile([], { aspect: 1 });
    expect(mobile.nodes).toEqual([]);
    const model = mobileModel([]);
    expect(drawing(model).sheets).toEqual([]);
    expect(tags(model)).toEqual([]);
  });

  it("is the same mobile every time", () => {
    expect(mobileModel(projects).mobile).toEqual(mobileModel(projects).mobile);
    expect(drawing(mobileModel(many(25)))).toEqual(
      drawing(mobileModel(many(25)))
    );
  });

  it("keeps swinging sheets clear of one another", () => {
    // Side by side, two loads' discs never overlap; stacked, the tail hangs
    // below the head. Check every pair of sibling sheets at rest.
    const model = mobileModel(many(30));
    const { mobile, rig } = model;
    for (const a of mobile.leafOf) {
      for (const b of mobile.leafOf) {
        if (a >= b) continue;
        const na = mobile.nodes[a];
        const nb = mobile.nodes[b];
        if (!na || !nb) continue;
        const dx = (rig.hole[a * 3] ?? 0) - (rig.hole[b * 3] ?? 0);
        const dz = (rig.hole[a * 3 + 2] ?? 0) - (rig.hole[b * 3 + 2] ?? 0);
        const ya = rig.hole[a * 3 + 1] ?? 0;
        const yb = rig.hole[b * 3 + 1] ?? 0;
        const apart = Math.hypot(dx, dz) >= na.reach + nb.reach - 1e-6;
        const above = ya - na.depth >= yb - 1e-6 || yb - nb.depth >= ya - 1e-6;
        expect(apart || above).toBe(true);
      }
    }
  });
});

describe("frame", () => {
  it.each([
    ["one", projects.slice(0, 1)],
    ["fallback", projects],
    ["forty", many(40)],
    ["odd", odd],
  ])("fits the whole %s mobile inside the frame", (_, sources) => {
    const model = mobileModel(sources);
    const boxes = sheetBoxes(model.mobile, model.rig, model.frame);
    for (const box of boxes) {
      expect(box).not.toBeNull();
      if (!box) continue;
      expect(box.left).toBeGreaterThanOrEqual(0);
      expect(box.right).toBeLessThanOrEqual(1);
      expect(box.top).toBeGreaterThanOrEqual(0);
      expect(box.bottom).toBeLessThanOrEqual(1);
    }
    // The top wire leaves through the top edge.
    const out = { u: 0, v: 0 };
    const root = model.mobile.nodes[0];
    if (root) {
      project(model.frame, 0, model.rig.hole[1] ?? 0, 0, out);
      expect(out.v).toBeGreaterThan(0);
    }
  });
});

describe("labels", () => {
  it("cut a crowded name from the name itself, longest first", () => {
    expect(shortNames("JioSaavn API (Rust)")).toEqual([
      "JioSaavn (Rust)",
      "JioSaavn",
    ]);
    expect(shortNames("JioSaavn API")).toEqual(["JioSaavn"]);
    expect(shortNames("example.dev")).toEqual(["example"]);
    expect(shortNames("Lipi")).toEqual([]);
    expect(shortNames("")).toEqual([]);
  });

  it("keep only the cuts that still name one project in the set", () => {
    expect(
      distinctShortNames(["JioSaavn API", "JioSaavn API (Rust)", "Lipi"])
    ).toEqual([[], ["JioSaavn (Rust)"], []]);
    // A cut that is another project's full name is not a cut.
    expect(distinctShortNames(["JioSaavn", "JioSaavn API"])).toEqual([[], []]);
    // Names that share nothing keep every cut.
    expect(distinctShortNames(["example.dev", "Lipi (web)"])).toEqual([
      ["example"],
      ["Lipi"],
    ]);
  });

  it("wrap a name of two or more words at its most even break", () => {
    expect(wrapName("JioSaavn API (Rust)")).toBe("JioSaavn\nAPI (Rust)");
    expect(wrapName("JioSaavn API")).toBe("JioSaavn\nAPI");
    expect(wrapName("Lipi")).toBe("");
  });

  it("never let two sheets of the hall read as one project, in either layout", () => {
    const { sources } = collection(projects);
    const names = sources.map((s) => s.name.trim());
    const allowed = distinctShortNames(names);
    const shown = new Map<number, string[]>();
    for (const [aspect, em] of [
      [FRAME_ASPECT, undefined],
      [1.2, 0.021],
    ]) {
      const placed = tags(mobileModel(sources, aspect), em);
      const seen = new Set<string>();
      for (const tag of placed) {
        const full = names[tag.element] ?? "";
        if (!tag.name) continue;
        // Its own name (on one line or two), or a cut no other project shares.
        expect([
          full,
          wrapName(full),
          ...(allowed[tag.element] ?? []),
        ]).toContain(tag.name);
        // A cut is never another project's name, nor a word another starts with.
        const cut = tag.name !== full && tag.name !== wrapName(full);
        for (const [k, other] of names.entries()) {
          if (k === tag.element) continue;
          expect(tag.name).not.toBe(other);
          if (cut) expect(other.startsWith(`${tag.name} `)).toBe(false);
        }
        expect(seen.has(tag.name)).toBe(false);
        seen.add(tag.name);
        shown.set(tag.element, [...(shown.get(tag.element) ?? []), tag.name]);
      }
    }
    expect(shown.size).toBe(sources.length);
  });

  it("name every sheet of the hall, phone and wide", () => {
    const { sources } = collection(projects);
    for (const [aspect, em] of [
      [FRAME_ASPECT, undefined],
      [1.2, 0.021],
    ]) {
      const placed = tags(mobileModel(sources, aspect), em);
      expect(placed).toHaveLength(sources.length);
      for (const tag of placed) expect(tag.name).toBeTruthy();
    }
  });

  const overlap = (
    a: { left: number; top: number; right: number; bottom: number },
    b: { left: number; top: number; right: number; bottom: number }
  ) =>
    a.left < b.right &&
    b.left < a.right &&
    a.top < b.bottom &&
    b.top < a.bottom;

  const em = 0.026;
  const rectOf = (t: Tag) => ({
    left: t.u,
    top: t.v,
    right: t.u + t.w,
    bottom: t.v + t.h,
  });

  it.each([
    ["fallback", projects],
    ["forty", many(40)],
    ["odd", odd],
  ])("never collide, and stay inside the frame (%s)", (_, sources) => {
    const model = mobileModel(sources);
    const placed = tags(model);
    expect(placed.length).toBeGreaterThan(0);
    const reach = faceBoxes(
      model.elements,
      model.mobile,
      model.rig,
      model.frame
    );
    const rest = restBoxes(
      model.elements,
      model.mobile,
      model.rig,
      model.frame
    );
    const rods = rodBoxes(model.mobile, model.rig, model.frame);
    const rects = placed.map(rectOf);
    rects.forEach((r, i) => {
      const t = placed[i];
      if (!t) return;
      // A name set on two lines is as wide as its longer line.
      const longest = Math.max(
        0,
        ...(t.name ?? "").split("\n").map((line) => line.length)
      );
      expect(t.w).toBeCloseTo(
        ((t.figure.length + (t.name ? longest + 1 : 0)) * 0.58 + 0.9) * em
      );
      expect(r.left).toBeGreaterThanOrEqual(0);
      expect(r.right).toBeLessThanOrEqual(1);
      expect(r.top).toBeGreaterThanOrEqual(0);
      expect(r.bottom).toBeLessThanOrEqual(1);
      reach.forEach((o, k) => {
        if (o && k !== t.element) expect(overlap(r, o)).toBe(false);
      });
      const own = rest[t.element];
      if (own) expect(overlap(r, own)).toBe(false);
      for (const o of rods) expect(overlap(r, o)).toBe(false);
      rects.forEach((s, j) => {
        if (i !== j) expect(overlap(r, s)).toBe(false);
      });
    });
  });

  it.each([
    ["phone", FRAME_ASPECT, em],
    ["wide", 1.2, 0.021],
  ])(
    "label every sheet of the fallback mobile, names first (%s)",
    (_, aspect, size) => {
      const model = mobileModel(projects, aspect);
      const placed = tags(model, size);
      expect(placed.map((t) => t.element)).toEqual(
        model.elements.map((el) => el.index)
      );
      // At most one label falls back to its figure alone.
      expect(placed.filter((t) => t.name === null).length).toBeLessThanOrEqual(
        1
      );
    }
  );

  it.each([
    ["fallback", projects, FRAME_ASPECT, em],
    ["fallback wide", projects, 1.2, 0.021],
    ["forty", many(40), FRAME_ASPECT, em],
    ["odd", odd, FRAME_ASPECT, em],
  ])(
    "sit right beside their own sheet, or point to it (%s)",
    (_, sources, aspect, size) => {
      const model = mobileModel(sources, aspect);
      const boxes = restBoxes(
        model.elements,
        model.mobile,
        model.rig,
        model.frame
      );
      const distance = (
        u: number,
        v: number,
        b: { left: number; top: number; right: number; bottom: number }
      ) =>
        Math.hypot(
          Math.max(0, b.left - u, u - b.right),
          Math.max(0, b.top - v, v - b.bottom) / model.frame.aspect
        );
      const start = { u: 0, v: 0 };
      for (const t of tags(model, size)) {
        const own = boxes[t.element];
        if (!own) throw new Error(`no box for element ${t.element}`);
        const r = rectOf(t);
        if (t.leader) {
          // The leader ends on its own sheet and crosses no other.
          tagAnchor(t.side, r, start);
          const eu = start.u + t.leader.du;
          const ev = start.v + t.leader.dv;
          expect(distance(eu, ev, own)).toBeLessThan(1e-9);
          boxes.forEach((other, k) => {
            if (!other || k === t.element) return;
            const shrunk = {
              left: other.left + 0.005,
              top: other.top + 0.005,
              right: other.right - 0.005,
              bottom: other.bottom - 0.005,
            };
            if (shrunk.left < shrunk.right && shrunk.top < shrunk.bottom) {
              expect(segmentHitsBox(start.u, start.v, eu, ev, shrunk)).toBe(
                false
              );
            }
          });
          continue;
        }
        // Within the cap of its sheet's outline (gap included)...
        const gapToBox = Math.hypot(
          Math.max(0, own.left - r.right, r.left - own.right),
          Math.max(0, own.top - r.bottom, r.top - own.bottom) /
            model.frame.aspect
        );
        expect(gapToBox).toBeLessThanOrEqual(NEAR_EMS * size + 1e-9);
        // ...and nearer its own sheet than any other.
        const u = (r.left + r.right) / 2;
        const v = (r.top + r.bottom) / 2;
        const mine = distance(u, v, own);
        boxes.forEach((other, k) => {
          if (other && k !== t.element) {
            expect(distance(u, v, other)).toBeGreaterThanOrEqual(mine * 0.5);
          }
        });
      }
    }
  );
});

describe("rig", () => {
  it("rests at its pose, and a push dies away within seconds", () => {
    const model = mobileModel(projects);
    const rig = createRig(model.mobile);
    expect(advance(rig, model.mobile, 1 / 60)).toBe(false);
    for (let i = 0; i < rig.count; i++) nudge(rig, i, 0.8, 0.3, -0.3);
    expect(energy(rig)).toBeGreaterThan(0);
    let t = 0;
    let moving = true;
    while (moving && t < 20) {
      moving = advance(rig, model.mobile, 1 / 60);
      t += 1 / 60;
    }
    expect(moving).toBe(false);
    expect(t).toBeLessThan(8);
    expect(energy(rig)).toBe(0);
  });

  it("turns the selected sheet to face the viewer and holds it there", () => {
    const model = mobileModel(projects);
    const rig = createRig(model.mobile);
    const leaf = model.mobile.leafOf[4] ?? -1;
    rig.facing = leaf;
    let t = 0;
    while (advance(rig, model.mobile, 1 / 60) && t < 20) t += 1 / 60;
    expect(t).toBeLessThan(8);
    const turn = worldTurn(rig, model.mobile, leaf);
    expect(Math.abs(Math.sin(turn))).toBeLessThan(1e-9);
    // Motion off: the same rest, at once.
    const still = createRig(model.mobile);
    still.facing = leaf;
    snap(still, model.mobile);
    expect(
      Math.abs(Math.sin(worldTurn(still, model.mobile, leaf)))
    ).toBeLessThan(1e-9);
  });

  it("carries a held sheet with the hand, then lets it swing back to rest", () => {
    const model = mobileModel(projects);
    const rig = createRig(model.mobile);
    const leaf = model.mobile.leafOf[2] ?? -1;
    pose(rig, model.mobile);
    const restX = rig.hole[leaf * 3] ?? 0;
    const restY = rig.hole[leaf * 3 + 1] ?? 0;
    const restZ = rig.hole[leaf * 3 + 2] ?? 0;
    const arm = model.mobile.nodes[leaf]?.parent ?? -1;
    const restPitch = rig.pitch[arm] ?? 0;
    // Half a second held 0.3 units to the right and 0.2 down.
    for (let f = 0; f < 30; f++) {
      grip(rig, model.mobile, leaf, 1.2, 0.2);
      expect(advance(rig, model.mobile, 1 / 60)).toBe(true);
    }
    pose(rig, model.mobile);
    const heldX = rig.hole[leaf * 3] ?? 0;
    // Its wire is short: the branch above swings to carry it the rest.
    expect(heldX - restX).toBeGreaterThan(0.6);
    expect(heldX - restX).toBeLessThan(1.4);
    // Its depth barely changes: across the screen stays across.
    expect(Math.abs((rig.hole[leaf * 3 + 2] ?? 0) - restZ)).toBeLessThan(
      0.5 * (heldX - restX)
    );
    // Down on its end rocks its arm.
    expect(Math.abs((rig.pitch[arm] ?? 0) - restPitch)).toBeGreaterThan(0.01);
    expect(Math.abs((rig.hole[leaf * 3 + 1] ?? 0) - restY)).toBeGreaterThan(0);
    letGo(rig);
    expect(rig.held).toBe(-1);
    let t = 0;
    while (advance(rig, model.mobile, 1 / 60) && t < 20) t += 1 / 60;
    expect(t).toBeGreaterThan(0.5);
    expect(t).toBeLessThan(8);
    expect(energy(rig)).toBe(0);
  });

  it("stays finite under a long, wild stir and big frame gaps", () => {
    const model = mobileModel(many(40));
    const rig = createRig(model.mobile);
    for (let f = 0; f < 600; f++) {
      for (let i = 0; i < rig.count; i += 3) nudge(rig, i, 5, 5, -5);
      advance(rig, model.mobile, f % 50 === 0 ? 2 : 1 / 60);
      pose(rig, model.mobile);
    }
    for (const v of rig.hole) expect(Number.isFinite(v)).toBe(true);
    for (const v of rig.body) expect(Number.isFinite(v)).toBe(true);
  });
});

describe("board", () => {
  it("round-trips, and reads junk as an empty mobile", () => {
    const board = encodeBoard(projects, 2);
    const back = decodeBoard(board);
    expect(back.facing).toBe(2);
    expect(back.sources.map((s) => s.slug)).toEqual(
      projects.map((p) => p.slug)
    );
    // The scene's mobile is the poster's mobile.
    expect(mobileModel(back.sources).mobile).toEqual(
      mobileModel(projects).mobile
    );
    const empty = { sources: [], facing: -1, aspects: [], alone: null };
    expect(decodeBoard("{")).toEqual(empty);
    expect(decodeBoard(null)).toEqual(empty);
    expect(decodeBoard('{"e":[[1,2,3]],"f":9}')).toEqual(empty);
  });

  it("names elements as scene items", () => {
    expect(itemElement("el:3")).toBe(3);
    expect(itemElement("el:-1")).toBe(-1);
    expect(itemElement("nav:1")).toBe(-1);
    expect(itemElement(null)).toBe(-1);
  });
});

describe("specimen", () => {
  it("fits a sheet in its square", () => {
    const d = specimenPath(silhouette("lipi").outline, 40);
    const nums = d.match(/-?\d+(\.\d+)?/g)?.map(Number) ?? [];
    expect(nums.length).toBeGreaterThan(10);
    for (const n of nums) {
      expect(n).toBeGreaterThanOrEqual(-0.1);
      expect(n).toBeLessThanOrEqual(40.1);
    }
    expect(specimenPath([], 40)).toBe("");
  });
});

describe("the facing drawing", () => {
  it("turns only the chosen sheet and keeps the rest of the drawing", () => {
    const model = mobileModel(projects);
    const rest = drawing(model);
    const facing = drawing(model, 2);
    expect(facing.rods).toEqual(rest.rods);
    const changed = facing.sheets.filter(
      (sheet, i) => sheet.d !== rest.sheets[i]?.d
    );
    expect(changed.map((sheet) => sheet.element)).toEqual([2]);
    expect(drawing(model, 99)).toEqual(rest);
  });
});
