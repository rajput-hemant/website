import {
  bridgeOf,
  openMask,
  sectionTitle,
} from "@/flavors/calibre/lib/bridges";
import { describe, expect, it } from "vitest";

describe("bridges", () => {
  it("gives up to three sections a bridge each", () => {
    expect([0, 1].map((i) => bridgeOf(i, 2))).toEqual([0, 1]);
    expect([0, 1, 2].map((i) => bridgeOf(i, 3))).toEqual([0, 1, 2]);
  });

  it("shares more sections out in order across all three bridges", () => {
    expect([0, 1, 2, 3, 4].map((i) => bridgeOf(i, 5))).toEqual([0, 0, 1, 1, 2]);
    expect(Array.from({ length: 7 }, (_, i) => bridgeOf(i, 7))).toEqual([
      0, 0, 0, 1, 1, 2, 2,
    ]);
  });

  it("lifts a bridge when any section under it is open", () => {
    const five = [true, false, false, false, true].map((open) => ({ open }));
    expect(openMask(five)).toBe(0b101);
    expect(openMask([{ open: false }, { open: true }])).toBe(0b10);
  });

  it("titles a section by its heading, else its opening words", () => {
    expect(sectionTitle("Why", "ignored")).toBe("Why");
    expect(sectionTitle(undefined, "  Short and sweet.  ")).toBe(
      "Short and sweet"
    );
    expect(
      sectionTitle(
        undefined,
        "A music streaming web app in the spirit of JioSaavn.com, with recently played tracks"
      )
    ).toBe("A music streaming web app in the spirit of…");
  });
});
