import { printWords } from "@/flavors/darkroom/lib/drying";
import { describe, expect, it } from "vitest";

describe("printWords", () => {
  it("prints the names when an item has three of them", () => {
    expect(
      printWords(
        "Working on Payments V2 at Zunta, across the frontend and the backend."
      )
    ).toBe("Payments V2 Zunta");
  });

  it("falls back to the first words", () => {
    expect(
      printWords("Rebuilding this site from the ground up, with Sanity.")
    ).toBe("Rebuilding this site");
  });

  it("never ends on a small word", () => {
    expect(printWords("Going deeper on backend systems and AI agents")).toBe(
      "Going deeper"
    );
  });

  it("copes with a single word", () => {
    expect(printWords("Reading.")).toBe("Reading");
  });
});
