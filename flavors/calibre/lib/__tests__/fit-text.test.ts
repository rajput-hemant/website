import { fitWords } from "@/flavors/calibre/lib/fit-text";
import { describe, expect, it } from "vitest";

// A measurer that allows `max` characters, as a ring of fixed room would.
const room = (max: number) => (s: string) => s.length <= max;

describe("fitting an engraved line", () => {
  it("keeps a line that fits whole", () => {
    expect(fitWords("  How do you   test 3D?  ", room(40))).toBe(
      "How do you test 3D?"
    );
  });

  it("cuts at the longest run of whole words that fits, with an ellipsis", () => {
    const text = "What made you pick a watch movement for a portfolio site?";
    const fitted = fitWords(text, room(30));
    expect(fitted).toBe("What made you pick a watch…");
    expect(fitted.length).toBeLessThanOrEqual(30);
  });

  it("drops trailing punctuation before the ellipsis", () => {
    expect(fitWords("Hello there, friend of mine", room(14))).toBe(
      "Hello there…"
    );
  });

  it("gives an ellipsis alone when not even a word fits", () => {
    expect(fitWords("Supercalifragilistic word", room(3))).toBe("…");
  });
});
