import { RECORD, releasesOf } from "@/flavors/runout/lib/release";
import {
  armYaw,
  bandCodeOf,
  bandItem,
  CAMERA,
  DECK,
  decodeBoard,
  encodeBoard,
  LIGHT_PIVOT,
  releaseItem,
  releaseKeyOf,
  rise,
  STAGE,
  stageRelease,
  stageTilt,
} from "@/flavors/runout/lib/stage";
import { describe, expect, it } from "vitest";

import { projects } from "@/content/fallback";

describe("stage board", () => {
  const releases = releasesOf(projects, "HR").map((r) =>
    stageRelease(r, "Ada Lovelace", "HR")
  );

  it("round-trips through the slot's data attribute", () => {
    const board = { current: 2, releases };
    expect(decodeBoard(encodeBoard(board))).toEqual(board);
  });

  it("drops malformed input instead of throwing", () => {
    expect(decodeBoard(null)).toBeNull();
    expect(decodeBoard("{")).toBeNull();
    expect(decodeBoard("[]")).toBeNull();
    expect(decodeBoard('{"releases":[{"title":"no key"}]}')).toBeNull();
    const clamped = decodeBoard(
      JSON.stringify({ current: 99, releases: [{ key: "r1", seed: -1 }] })
    );
    expect(clamped?.current).toBe(0);
    expect(clamped?.releases[0]?.title).toBe("Untitled");
    expect(clamped?.releases[0]?.tracks).toEqual({ A: [], B: [] });
  });

  it("names scene items and reads them back", () => {
    expect(releaseKeyOf(releaseItem("r1001"))).toBe("r1001");
    expect(bandCodeOf(bandItem("A2"))).toBe("A2");
    expect(releaseKeyOf(bandItem("A2"))).toBeNull();
    expect(releaseKeyOf("release:")).toBeNull();
    expect(bandCodeOf(null)).toBeNull();
  });
});

describe("the deck seen across the table", () => {
  const centre = { x: STAGE.outX, z: 0 };
  const stylus = (reach: number) => {
    const yaw = armYaw(reach);
    return {
      x: LIGHT_PIVOT.x + Math.cos(yaw) * DECK.arm.length,
      z: LIGHT_PIVOT.z + Math.sin(yaw) * DECK.arm.length,
    };
  };

  it("swings the stylus onto any radius of the record, on its near right side", () => {
    for (const f of [RECORD.programInner, 0.7, RECORD.programOuter]) {
      const reach = STAGE.record.r * f;
      const at = stylus(reach);
      expect(Math.hypot(at.x - centre.x, at.z - centre.z)).toBeCloseTo(
        reach,
        6
      );
      expect(at.x).toBeGreaterThan(centre.x);
      expect(at.z).toBeGreaterThan(centre.z - 0.05);
    }
  });

  it("swings inwards as the reach shrinks, and clamps out of reach", () => {
    expect(armYaw(0.2)).toBeGreaterThan(armYaw(0.4));
    expect(Number.isFinite(armYaw(5))).toBe(true);
    expect(Number.isFinite(armYaw(0))).toBe(true);
  });

  it("lays the still on the table at the camera's angle", () => {
    const tilt = stageTilt();
    expect(tilt).toContain(`rotateX(${CAMERA.tilt}deg)`);
    expect(tilt).toMatch(/^perspective\(calc\(100cqw \* [\d.]+\)\)/);
    expect(rise(0)).toBe(0);
    expect(rise(0.1)).toBeGreaterThan(0);
  });
});
