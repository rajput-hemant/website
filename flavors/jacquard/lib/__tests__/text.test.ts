import { count, publicHost, sentence } from "@/flavors/jacquard/lib/text";
import { describe, expect, it } from "vitest";

describe("count", () => {
  it("says one in the singular and the rest in the plural", () => {
    expect(count(1, "trial")).toBe("1 trial");
    expect(count(0, "trial")).toBe("0 trials");
    expect(count(3, "time")).toBe("3 times");
    expect(count(2, "reply", "replies")).toBe("2 replies");
  });
});

describe("sentence", () => {
  it("turns a note after a link into its own sentence", () => {
    expect(sentence("Moved with my manager")).toBe(" Moved with my manager.");
    expect(sentence("Moved with my manager.")).toBe(" Moved with my manager.");
    expect(sentence(undefined)).toBe("");
    expect(sentence("  ")).toBe("");
  });
});

describe("publicHost", () => {
  it("prints a public address bare", () => {
    expect(publicHost("https://example.dev")).toBe("example.dev");
    expect(publicHost("https://example.dev/cv/")).toBe("example.dev/cv");
  });
  it("never prints a dev host as the site", () => {
    expect(publicHost("http://localhost:3000")).toBeNull();
    expect(publicHost("http://127.0.0.1:4610")).toBeNull();
    expect(publicHost("http://app.local")).toBeNull();
    expect(publicHost("not a url")).toBeNull();
  });
});
