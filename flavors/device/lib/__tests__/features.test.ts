import { describe, expect, it } from "vitest";

import { productFeatures } from "../features";
import { anchorsFor } from "../scene/drawing";
import { views } from "../scene/poses";

describe("productFeatures", () => {
  it("opens on the program, ends on the rating plate, and alternates sides", () => {
    const features = productFeatures({
      notes: ["a", "b", "c", "d"],
      connections: true,
    });
    expect(features.map((f) => f.id)).toEqual([
      "overview",
      "a",
      "b",
      "c",
      "d",
      "specifications",
      "parts",
      "connections",
      "rating-plate",
    ]);
    expect(features.map((f) => f.side).slice(0, 3)).toEqual([
      "left",
      "right",
      "left",
    ]);
    // The notes take the parts in turn, and wrap.
    expect(features[1]?.view).toBe("dial");
    expect(features[4]?.view).toBe("dial");
  });

  it("leaves out the connections when there is nothing to link", () => {
    const ids = productFeatures({ notes: [], connections: false }).map(
      (f) => f.id
    );
    expect(ids).not.toContain("connections");
    expect(ids).toHaveLength(4);
  });

  it("frames each feature's part inside its view", () => {
    for (const feature of productFeatures({
      notes: ["a", "b", "c"],
      connections: true,
    })) {
      const at = anchorsFor(views[feature.view])[feature.anchor];
      expect(at.x, feature.id).toBeGreaterThan(8);
      expect(at.x, feature.id).toBeLessThan(92);
      expect(at.y, feature.id).toBeGreaterThan(8);
      expect(at.y, feature.id).toBeLessThan(92);
    }
  });
});
