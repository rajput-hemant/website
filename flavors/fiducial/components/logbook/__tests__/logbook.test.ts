import { describe, expect, it } from "vitest";

import { initialsOf } from "../logbook";

describe("initialsOf", () => {
  it("signs with the first letter of each word, up to three", () => {
    expect(initialsOf("Ada Lovelace")).toBe("AL");
    expect(initialsOf("  grace   brewster murray hopper ")).toBe("GBM");
  });

  it("skips words without letters and keeps accents", () => {
    expect(initialsOf("Émile 42 Zola")).toBe("ÉZ");
  });

  it("falls back to a question mark", () => {
    expect(initialsOf("")).toBe("?");
  });
});
