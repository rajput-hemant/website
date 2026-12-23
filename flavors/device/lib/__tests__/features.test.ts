import { describe, expect, it } from "vitest";

import { noteTitle, productFeatures, VIEW_ANCHOR } from "../features";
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

describe("VIEW_ANCHOR", () => {
  it("starts each feature's leader at the part its view frames", () => {
    const features = productFeatures({ notes: ["a", "b"], connections: true });
    for (const feature of features) {
      expect(VIEW_ANCHOR[feature.view]).toBe(feature.anchor);
    }
  });
});

describe("noteTitle", () => {
  const block = (text: string) => ({
    _type: "block",
    _key: "k",
    style: "normal",
    markDefs: [],
    children: [{ _type: "span", _key: "s", text, marks: [] }],
  });

  it("takes the note's first clause, word for word", () => {
    expect(
      noteTitle([block("Next.js 14 and TypeScript, Valtio for state and Zod.")])
    ).toBe("Next.js 14 and TypeScript");
    expect(noteTitle([block("A tiny parser. It reads Markdown.")])).toBe(
      "A tiny parser"
    );
  });

  it("shortens a long clause at a word and is null with no words", () => {
    expect(
      noteTitle([block("one two three four five six seven eight nine")])
    ).toBe("one two three four five six seven\u2026");
    expect(noteTitle([])).toBeNull();
    expect(noteTitle([block("   ")])).toBeNull();
  });
});
