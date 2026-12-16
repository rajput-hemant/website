import {
  formFor,
  glasses,
  indexForm,
  indexGlass,
} from "@/flavors/lens/lib/optics";
import {
  encodeForm,
  encodeGlass,
  parseForm,
  parseGlass,
  sameForm,
  titleFit,
} from "@/flavors/lens/lib/scene/plate";
import { describe, expect, it } from "vitest";

describe("lens plate attributes", () => {
  it("round-trips a form and a glass through the DOM", () => {
    const form = formFor("atlas");
    expect(sameForm(parseForm(encodeForm(form)), form)).toBe(true);
    expect(parseGlass(encodeGlass(glasses.active))).toEqual({
      nC: glasses.active.nC,
      nd: glasses.active.nd,
      nF: glasses.active.nF,
    });
  });

  it("falls back to the index plate for anything malformed", () => {
    expect(parseForm(null)).toBe(indexForm);
    expect(parseForm("6 0.3 nope 0.5 0")).toBe(indexForm);
    expect(parseForm("6 0.3 0.5")).toBe(indexForm);
    expect(parseGlass("")).toBe(indexGlass);
    expect(parseGlass("0.5 1.5 1.6")).toBe(indexGlass);
    expect(parseGlass("1.5 1.6 9")).toBe(indexGlass);
  });

  it("clamps a form into what the geometry can build", () => {
    expect(parseForm("40 -1 9 2 -5")).toEqual({
      sides: 12,
      round: 0,
      depth: 1,
      crown: 1,
      twist: -1,
    });
  });

  it("sets long titles smaller so they stay on one line", () => {
    expect(titleFit("Lens")).toBe(26);
    expect(titleFit("A rather long project name")).toBeLessThan(7);
    expect(titleFit("ab")).toBe(26);
  });
});
