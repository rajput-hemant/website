import { publicHost } from "@/flavors/press/lib/host";
import { describe, expect, it } from "vitest";

describe("publicHost", () => {
  it("prints a public address without its scheme", () => {
    expect(publicHost("https://example.com")).toBe("example.com");
    expect(publicHost("https://example.com/")).toBe("example.com");
    expect(publicHost("https://example.com:8443/site/")).toBe(
      "example.com:8443/site"
    );
  });

  it("prints nothing for a dev or unparseable address", () => {
    for (const url of [
      "http://localhost:3000",
      "http://127.0.0.1:4000",
      "http://0.0.0.0",
      "http://[::1]:3000",
      "http://press.localhost",
      "http://mac.local",
      "not a url",
    ]) {
      expect(publicHost(url)).toBeNull();
    }
  });
});
