import { describe, expect, it } from "vitest";

import { STOP_NAME_MAX, stopName } from "../stop-names";

const para = (text: string) => ({
  _type: "block",
  _key: text.slice(0, 4),
  style: "normal",
  markDefs: [],
  children: [{ _type: "span", _key: "s", text, marks: [] }],
});

describe("stopName", () => {
  it("uses the heading when there is one", () => {
    expect(stopName({ heading: "Offline", body: [para("x")] }, 3)).toBe(
      "Offline"
    );
  });

  it("names an unheaded section from its opening words", () => {
    const name = stopName(
      { body: [para("A music streaming web app in the spirit of JioSaavn")] },
      0
    );
    expect(name).toBe("A music streaming web…");
    expect(name.length).toBeLessThanOrEqual(STOP_NAME_MAX + 1);
  });

  it("keeps a short paragraph whole, without trailing punctuation", () => {
    expect(stopName({ body: [para("Built in a weekend.")] }, 1)).toBe(
      "Built in a weekend"
    );
  });

  it("never invents a name for a section without words", () => {
    expect(stopName({ body: [] }, 0)).toBe("Boarding");
    expect(stopName({ body: [] }, 2)).toBe("Stop 3");
  });
});
