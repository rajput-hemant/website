import { encodeBed } from "@/flavors/herbarium/lib/specimen/bed-layout";
import {
  encodeGrowth,
  growthParams,
} from "@/flavors/herbarium/lib/specimen/grow";
import { PerspectiveCamera } from "three";
import { describe, expect, it } from "vitest";

import { Bed } from "../bed";

const board = (slug: string, year: number) =>
  encodeGrowth(
    growthParams(
      { slug, year, stack: ["a", "b", "c"], status: "maintained" },
      2026
    )
  );

const bed = encodeBed(
  ["fern", "moss", "sedge"].map((slug, i) => ({
    slug,
    board: board(slug, 2021 + i),
  }))
);

describe("Bed", () => {
  it("lifts the one plant the key determines out at once, and sets it back", () => {
    const b = new Bed();
    b.show(bed, null, true);
    const wilt = b.uniforms.uWilt.value;
    expect([...wilt.slice(0, 3)]).toEqual([0, 0, 0]);

    b.setAlive(["fern", "moss"]);
    expect(wilt[0]).toBe(0);

    b.setAlive(["moss"]);
    // Gone from the bed the moment it is determined: never in two places.
    expect(wilt[1]).toBe(-1);

    b.setAlive(null);
    const camera = new PerspectiveCamera();
    const still = { x: 0, y: 0, inside: false };
    for (let i = 0; i < 400 && b.frame(1 / 60, still, camera, 3); i++);
    expect([...wilt.slice(0, 3)]).toEqual([0, 0, 0]);
  });
});
