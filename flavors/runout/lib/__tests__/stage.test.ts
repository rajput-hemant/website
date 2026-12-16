import { releasesOf } from "@/flavors/runout/lib/release";
import {
  bandCodeOf,
  bandItem,
  decodeBoard,
  encodeBoard,
  releaseItem,
  releaseKeyOf,
  stageRelease,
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
