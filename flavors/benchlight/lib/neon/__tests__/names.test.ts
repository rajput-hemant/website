import { clean, legendOf } from "@/flavors/benchlight/lib/neon/sign";
import { describe, expect, it } from "vitest";

describe("names the alphabet can bend", () => {
  it("lowercases, takes accents off and spells a few signs out", () => {
    expect(clean("Café Noir")).toBe("cafe noir");
    expect(clean("Straße")).toBe("strasse");
    expect(clean("R&D Lab")).toBe("r and d lab");
    expect(clean("Don't Panic!")).toBe("dont panic");
    expect(clean("Hello, World: v2.0")).toBe("hello world v2.0");
    expect(clean("C++ Notes")).toBe("c++ notes");
    expect(clean("音乐")).toBe("");
  });

  it("breaks a long word after a hyphen, and falls back to the slug", () => {
    expect(legendOf("Ångström-Toolkit", "x").lines).toEqual([
      "angstrom-",
      "toolkit",
    ]);
    expect(legendOf("音乐", "music-box").lines).toEqual(["music box"]);
  });
});
