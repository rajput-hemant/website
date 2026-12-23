import { FORMS } from "@/flavors/enfilade/lib/gallery";
import {
  pieceDepth,
  silhouette,
  workHeight,
} from "@/flavors/enfilade/lib/scene/forms";
import { HALL, vantage } from "@/flavors/enfilade/lib/scene/hall";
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

  it("vanishes the axis in the right half of the foyer, clear of the name", () => {
    const p = projector(vantage({ kind: "entrance" }), 1600, 1000);
    // A point far down the axis stands for the line of doorways.
    const far = p.toPlate(p.toCamera([0, 1.6, -400]));
    expect(far).not.toBeNull();
    const x = (far?.[0] ?? 0) / 1600;
    expect(x).toBeGreaterThan(0.6);
    expect(x).toBeLessThan(0.8);
  });
});
