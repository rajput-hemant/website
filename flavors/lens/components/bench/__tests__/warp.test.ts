import { formFor } from "@/flavors/lens/lib/optics";
import { CLEAR } from "@/flavors/lens/lib/scene/aperture";
import { restPose } from "@/flavors/lens/lib/scene/pose";
import { describe, expect, it } from "vitest";

import { outlineOf, outlineOfClip } from "../carried-warp";
import { clipPolygon, lineOf, outlinePoints, pathOf } from "../lens-drawing";
import { profileImage } from "../loupe-warp";

/** The numbers in a path, in order. */
const numbers = (d: string) =>
  (d.match(/-?(?:\d+\.?\d*|\.\d+)/g) ?? []).map(Number);

describe("the drawn lens's paths", () => {
  const points: [number, number][] = [
    [0.93214, 0],
    [0.5, -0.25],
    [-0.0004, 0.12345],
    [-1, -0.9996],
  ];

  it("writes each point within a thousandth, y flipped", () => {
    const got = numbers(lineOf(points));
    const want = points.flatMap(([x, y]) => [x, -y]);
    expect(got).toHaveLength(want.length);
    got.forEach((v, i) => expect(v).toBeCloseTo(want[i] ?? NaN, 3));
  });

  it("drops leading zeros and spaces a minus sign already parts", () => {
    expect(lineOf(points)).toBe("M.932 0 .5 .25 0-.123-1 1");
    expect(pathOf(points)).toBe("M.932 0 .5 .25 0-.123-1 1Z");
    expect(lineOf([])).toBe("");
  });
});

describe("the warp", () => {
  const form = formFor("infinitunes");
  const pose = restPose("project", form.twist);
  const stretch = 2;

  it("reads back the outline the server stamped into a profile", () => {
    const outline = outlinePoints(form, 1, pose, stretch)
      .filter((_, i) => i % 2 === 0)
      .map(([x, y]): [number, number] => [
        0.5 + (x / stretch) * 0.5,
        0.5 - (y / stretch) * 0.5,
      ]);
    const back = outlineOf(profileImage(outline));
    expect(back).toHaveLength(outline.length);
    back.forEach(([x, y], i) => {
      expect(x).toBeCloseTo(outline[i]?.[0] ?? NaN, 3);
      expect(y).toBeCloseTo(outline[i]?.[1] ?? NaN, 3);
    });
  });

  it("draws a deferred profile from the loupe's square clip, as served", () => {
    const clip = clipPolygon(form, pose, stretch, 1, stretch);
    const served = outlinePoints(form, 1, pose, stretch)
      .filter((_, i) => i % 2 === 0)
      .map(([x, y]): [number, number] => [
        0.5 + (x / stretch) * 0.5,
        0.5 - (y / stretch) * 0.5,
      ]);
    const drawn = outlineOfClip(clip);
    expect(drawn).toHaveLength(served.length);
    drawn.forEach(([x, y], i) => {
      expect(x).toBeCloseTo(served[i]?.[0] ?? NaN, 4);
      expect(y).toBeCloseTo(served[i]?.[1] ?? NaN, 4);
    });
  });

  it("keeps a stretched glass inside the middle of its square box", () => {
    const ys = outlineOfClip(clipPolygon(form, pose, stretch, 1, stretch)).map(
      ([, y]) => y
    );
    expect(Math.min(...ys)).toBeGreaterThan(0.5 - 0.5 / stretch - 0.05);
    expect(Math.max(...ys)).toBeLessThan(0.5 + 0.5 / stretch + 0.05);
  });

  it("is white across the outermost band, so the plate meets at the outline", () => {
    const image = decodeURIComponent(
      profileImage(
        [
          [0, 0],
          [1, 0],
          [1, 1],
        ],
        CLEAR
      )
    );
    const fills = [...image.matchAll(/fill="#([0-9a-f]{6})"/g)].map(
      (m) => m[1]
    );
    // The stamps, from the outline in: white, then darker, black inside.
    expect(fills[0]).toBe("ffffff");
    expect(fills[1]).not.toBe("ffffff");
    expect(fills.at(-1)).toBe("000000");
  });
});
