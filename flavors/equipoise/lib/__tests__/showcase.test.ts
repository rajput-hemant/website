import { describe, expect, it } from "vitest";

import { projects } from "@/content/fallback";
import type { Project } from "@/lib/data/types";

import { collection, newestMoving } from "../collection";
import {
  aloneModel,
  presentFor,
  tipDegrees,
  tipped,
  WEIGHT_SHARE,
} from "../mobile/alone";
import { torque } from "../mobile/balance";
import {
  decodeBoard,
  encodeBoard,
  mobileModel,
  nearestAspect,
} from "../mobile/model";
import {
  advance,
  createRig,
  energy,
  MAX_TIP,
  pose,
  push,
  tipArms,
} from "../mobile/rig";

const c = collection(projects);
const tools = ["Next.js", "TypeScript", "Tailwind CSS", "Supabase", "Jotai"];

function settles(run: (dt: number) => boolean, seconds: number) {
  let t = 0;
  while (t < seconds) {
    if (!run(1 / 60)) return t;
    t += 1 / 60;
  }
  return Number.POSITIVE_INFINITY;
}

describe("the coupled rig", () => {
  it("passes a push on one sheet up the whole mobile, then comes to rest", () => {
    const model = mobileModel(c.sources);
    const rig = createRig(model.mobile);
    const leaf = model.mobile.leafOf[c.sources.length - 1] ?? -1;
    push(rig, model.mobile, leaf, 1.5, 1);
    // The top arm moves too: a push travels up the branch.
    expect(
      Math.abs(rig.pitchV[0] ?? 0) + Math.abs(rig.yawV[0] ?? 0)
    ).toBeGreaterThan(0);
    // One step later the other branches answer through the coupling.
    advance(rig, model.mobile, 1 / 60);
    const moved = model.mobile.nodes.filter(
      (_, i) => Math.abs(rig.swingZV[i] ?? 0) > 1e-6
    ).length;
    expect(moved).toBeGreaterThan(3);
    const t = settles((dt) => advance(rig, model.mobile, dt), 20);
    expect(t).toBeLessThan(12);
    expect(energy(rig)).toBe(0);
  });

  it("stays finite under a long series of hard pushes", () => {
    const model = mobileModel(c.sources);
    const rig = createRig(model.mobile);
    for (let k = 0; k < 600; k++) {
      const leaf = model.mobile.leafOf[k % c.sources.length] ?? -1;
      push(rig, model.mobile, leaf, (k % 7) - 3, (k % 5) - 2);
      advance(rig, model.mobile, k % 9 === 0 ? 0.5 : 1 / 60);
    }
    pose(rig, model.mobile);
    for (const v of rig.hole) expect(Number.isFinite(v)).toBe(true);
  });
});

describe("a sheet hung alone", () => {
  const source = c.sources[1];
  if (!source) throw new Error("fallback content has projects");
  const model = aloneModel(source, c.last, tools);

  it("balances every arm with every weight on, the weights a share of the sheet", () => {
    for (const node of model.mobile.nodes) {
      expect(Math.abs(torque(node, model.mobile.nodes))).toBeLessThan(1e-9);
    }
    const weights = model.elements.slice(1).reduce((s, el) => s + el.area, 0);
    expect(weights).toBeCloseTo((model.elements[0]?.area ?? 0) * WEIGHT_SHARE);
    // The sheet is the size it is in the whole mobile.
    expect(model.elements[0]?.area).toBeCloseTo(c.elements[1]?.area ?? -1);
  });

  it("rests level with every tool on, and tips toward the sheet as tools come off", () => {
    const rig = createRig(model.mobile);
    tipArms(rig, model.mobile, () => true);
    expect(rig.restPitch.every((p) => p === 0)).toBe(true);
    let last = 0;
    for (let n = 1; n <= tools.length; n++) {
      const off = Array.from({ length: n }, (_, i) => i);
      const on = presentFor(model, off);
      tipArms(rig, model.mobile, (leaf) => on[leaf] === 1);
      const tip = tipDegrees(model, rig);
      expect(tip).toBeGreaterThan(last - 1e-9);
      expect(Math.abs(rig.restPitch[0] ?? 0)).toBeLessThanOrEqual(MAX_TIP);
      last = tip;
    }
    expect(last).toBeGreaterThan(5);
  });

  it("swings to its tip and stops the clock", () => {
    const rig = createRig(model.mobile);
    const on = presentFor(model, [0, 2]);
    tipArms(rig, model.mobile, (leaf) => on[leaf] === 1);
    const t = settles((dt) => advance(rig, model.mobile, dt), 20);
    expect(t).toBeLessThan(10);
    expect(rig.pitch[0]).toBeCloseTo(rig.restPitch[0] ?? 0, 12);
  });

  it("draws the tipped still without the weights taken off", () => {
    const all = tipped(model, []);
    const two = tipped(model, [0, 1]);
    expect(all.tip).toBe(0);
    expect(two.tip).toBeGreaterThan(0);
    expect(two.drawing.sheets.length).toBe(all.drawing.sheets.length - 2);
    expect(Math.abs(two.dv[0] ?? 0)).toBeGreaterThan(0);
  });

  it("hangs a sheet with no tools on its wire alone", () => {
    const bare = aloneModel(source, c.last, []);
    expect(bare.elements).toHaveLength(1);
    expect(tipped(bare, []).tip).toBe(0);
  });
});

describe("boards", () => {
  it("carry frame shapes and a sheet hung alone, and read junk safely", () => {
    const board = decodeBoard(
      encodeBoard(c.sources.slice(0, 1), -1, {
        aspects: [0.8333333, 2.1],
        alone: { tools, off: [1, 3], newest: 2025 },
      })
    );
    expect(board.aspects).toEqual([0.833, 2.1]);
    expect(board.alone).toEqual({ tools, off: [1, 3], newest: 2025 });
    const junk = decodeBoard(
      JSON.stringify({ e: [], f: 0, a: ["x", -1, 99], w: { t: [1], o: [7] } })
    );
    expect(junk.aspects).toEqual([]);
    expect(junk.alone).toEqual({ tools: [], off: [], newest: null });
    expect(decodeBoard(encodeBoard(c.sources)).alone).toBeNull();
  });

  it("picks the frame shape nearest the view", () => {
    expect(nearestAspect([0.83, 2.1], 1.8, 1)).toBe(2.1);
    expect(nearestAspect([0.83, 2.1], 0.6, 1)).toBe(0.83);
    expect(nearestAspect([], 3, 0.83)).toBe(0.83);
  });

  it("hangs a wide layout for a wide frame", () => {
    const tall = mobileModel(c.sources, 0.83);
    const wide = mobileModel(c.sources, 2.1);
    const shape = (m: typeof tall) => (2 * m.mobile.reach) / m.mobile.depth;
    expect(shape(wide)).toBeGreaterThan(shape(tall) * 1.8);
  });
});

describe("the sheet home turns to you", () => {
  it("is the newest still moving, the later on a tie", () => {
    const c = collection(projects);
    const i = newestMoving(c);
    const el = c.elements[i];
    expect(el).toBeDefined();
    expect(["active", "maintained"]).toContain(el?.status);
    for (const other of c.elements) {
      if (other.status !== "active" && other.status !== "maintained") continue;
      expect(other.year ?? 0).toBeLessThanOrEqual(el?.year ?? 0);
    }
  });
  it("falls back to the newest of all, and to none when empty", () => {
    expect(newestMoving(collection([]))).toBe(-1);
    const archived: Project["status"] = "archived";
    const c = collection(projects.map((p) => ({ ...p, status: archived })));
    const el = c.elements[newestMoving(c)];
    const newest = Math.max(...c.elements.map((e) => e.year ?? 0));
    expect(el?.year).toBe(newest);
  });
});
