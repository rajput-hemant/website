import { describe, expect, it } from "vitest";

import { blockText } from "@/lib/data/sections";

import { noteLead, productFeatures, VIEW_ANCHOR } from "../features";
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

describe("noteLead", () => {
  const span = (text: string, marks: string[] = []) => ({
    _type: "span",
    _key: text,
    text,
    marks,
  });
  const block = (...children: ReturnType<typeof span>[]) => ({
    _type: "block",
    _key: "k",
    style: "normal",
    markDefs: [],
    children,
  });

  it("heads a note with its whole first sentence, and the body goes on from the next", () => {
    const lead = noteLead([
      block(
        span("It started life in Rust with Axum. Free hosting was limited.")
      ),
      block(span("A second paragraph.")),
    ]);
    expect(lead?.heading).toBe("It started life in Rust with Axum");
    expect(lead?.rest.map(blockText)).toEqual([
      "Free hosting was limited.",
      "A second paragraph.",
    ]);
  });

  it("keeps the marks of the text it leaves, across spans", () => {
    const lead = noteLead([
      block(
        span("Built on "),
        span("Next.js", ["strong"]),
        span(". Uses "),
        span("Zod", ["em"]),
        span(" too.")
      ),
    ]);
    expect(lead?.heading).toBe("Built on Next.js");
    const rest = lead?.rest[0];
    expect(rest ? blockText(rest) : "").toBe("Uses Zod too.");
    expect(rest?.children[1]).toMatchObject({ text: "Zod", marks: ["em"] });
  });

  it("drops a one-sentence note's body, and does not split dotted names", () => {
    const lead = noteLead([block(span("A wrapper on Next.js 14 and Hono."))]);
    expect(lead).toEqual({
      heading: "A wrapper on Next.js 14 and Hono",
      rest: [],
    });
  });

  it("is null for a sentence too long to head the note, or no words", () => {
    const long = Array.from({ length: 30 }, (_, i) => `w${i}`).join(" ");
    expect(noteLead([block(span(`${long}.`))])).toBeNull();
    expect(noteLead([])).toBeNull();
    expect(noteLead([block(span("   "))])).toBeNull();
  });
});
