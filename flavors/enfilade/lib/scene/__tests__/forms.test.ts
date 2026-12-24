import { FORMS } from "@/flavors/enfilade/lib/gallery";
import {
  pieceDepth,
  silhouette,
  stackBlocks,
  workHeight,
} from "@/flavors/enfilade/lib/scene/forms";
import { HALL, plinthAt, vantage } from "@/flavors/enfilade/lib/scene/hall";
import { projector } from "@/flavors/enfilade/lib/scene/project";
import { describe, expect, it } from "vitest";

describe("enfilade works in the round", () => {
  it("gives every solid piece real depth, never a sheet", () => {
    for (const form of FORMS) {
      for (const shape of silhouette(form, workHeight(6))) {
        if (shape.kind === "disc") continue;
        const depth = pieceDepth(form, shape);
        expect(depth, form).toBeGreaterThanOrEqual(0.1);
        expect(depth, form).toBeLessThanOrEqual(HALL.plinth.width);
      }
    }
  });

  it("cuts a stack's blocks as deep as they are wide, so it reads as a cairn", () => {
    const [base] = silhouette("stack", workHeight(6));
    expect(base?.kind).toBe("poly");
    if (base?.kind !== "poly") return;
    expect(pieceDepth("stack", base)).toBeGreaterThan(0.4);
  });

  it("vanishes the axis in the right half of the door view, clear of the intro", () => {
    const p = projector(vantage({ kind: "entrance" }), 1600, 1000);
    // A point far down the axis stands for the line of doorways.
    const far = p.toPlate(p.toCamera([0, 1.6, -400]));
    expect(far).not.toBeNull();
    const x = (far?.[0] ?? 0) / 1600;
    expect(x).toBeGreaterThan(0.6);
    expect(x).toBeLessThan(0.85);
  });

  it("stands the first work whole right of the door's intro, the second inside the reveal", () => {
    const p = projector(vantage({ kind: "entrance" }), 1600, 1000);
    const at = (pt: readonly [number, number, number]) =>
      (p.toPlate(p.toCamera(pt))?.[0] ?? -1) / 1600;
    const one = plinthAt(1, -1);
    const half = HALL.plinth.width / 2;
    // The intro holds the left third.
    expect(at([one.x - half, 1, one.z + half])).toBeGreaterThan(0.34);
    expect(at([one.x + half, 1, one.z + half])).toBeLessThan(0.62);
    const two = plinthAt(2, 1);
    const jamb = at([HALL.door.width / 2, 1.5, -HALL.bay / 2]);
    expect(at([two.x + half, 1, two.z - half])).toBeLessThan(jamb);
    expect(jamb).toBeLessThan(1);
  });

  it("cuts a stack into one block per tool, as many as the plinth's notches", () => {
    for (const tools of [2, 5, 8, 9]) {
      const blocks = silhouette("stack", workHeight(6), tools);
      expect(blocks).toHaveLength(tools);
      for (const block of blocks) {
        if (block.kind !== "poly") continue;
        const xs = block.points.map(([x]) => x);
        expect(Math.max(...xs) - Math.min(...xs)).toBeGreaterThan(0.1);
      }
    }
    expect(stackBlocks(1)).toBe(2);
    expect(stackBlocks(14)).toBe(9);
  });
});
