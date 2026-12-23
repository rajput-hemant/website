import { describe, expect, it } from "vitest";

import { richText } from "@/content/fallback/rich-text";
import { splitSections } from "@/lib/data/sections";

import { focusDistances } from "../rack";
import { inBeamAtFirst, railElements, railLabel } from "../rail";

describe("rail", () => {
  const sections = splitSections(
    richText(
      "A music streaming web app, with playlists.",
      "It is built with Next.js.",
      "Short."
    )
  );

  it("names a section by its opening words, never more than it says", () => {
    const [first, , third] = sections;
    if (!first || !third) throw new Error("expected three sections");
    expect(railLabel(first, 1)).toBe("A music streaming web app");
    expect(railLabel(third, 3)).toBe("Short");
  });

  it("cuts a long opening with no early stop, and says so", () => {
    const [long] = splitSections(
      richText(
        "One two three four five six seven eight nine ten eleven twelve."
      )
    );
    if (!long) throw new Error("expected a section");
    expect(railLabel(long, 1)).toBe("One two three four five six…");
  });

  it("puts one element per section, then the stack and the figures", () => {
    const elements = railElements(sections, { stack: 3, figures: 1 });
    expect(elements.map((e) => e.kind)).toEqual([
      "section",
      "section",
      "section",
      "stack",
      "figures",
    ]);
    expect(elements.map((e) => e.n)).toEqual([1, 2, 3, 4, 5]);
    expect(new Set(elements.map((e) => e.id)).size).toBe(5);
  });

  it("folds sections past the limit into the last one kept", () => {
    const elements = railElements(sections, { stack: 0, figures: 0 }, 2);
    expect(elements).toHaveLength(2);
    expect(elements[1]?.section?.body).toHaveLength(2);
  });

  it("starts with two in the beam, or what there is", () => {
    expect(inBeamAtFirst(5)).toBe(2);
    expect(inBeamAtFirst(1)).toBe(1);
  });
});

describe("focus scale", () => {
  it("runs from the nearest mark to infinity without repeating", () => {
    const marks = focusDistances(9);
    expect(marks).toHaveLength(9);
    expect(marks[0]).toBe("0.45");
    expect(marks.at(-1)).toBe("∞");
    expect(new Set(marks).size).toBe(9);
    expect(focusDistances(1)).toEqual(["∞"]);
    expect(focusDistances(20)).toHaveLength(20);
  });
});
