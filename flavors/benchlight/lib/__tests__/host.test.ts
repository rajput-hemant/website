import { publicHost } from "@/flavors/benchlight/lib/host";
import { describe, expect, it } from "vitest";

describe("the site's public host", () => {
  it("names a public host without its scheme or www", () => {
    expect(publicHost("https://www.example.dev/")).toBe("example.dev");
    expect(publicHost("https://example.dev")).toBe("example.dev");
  });

  it("never names a local or private machine", () => {
    for (const url of [
      "http://localhost:3000",
      "http://127.0.0.1:3000",
      "http://app.localhost",
      "http://box.local",
      "http://[::1]:3000",
      "http://intranet",
      "not a url",
    ]) {
      expect(publicHost(url)).toBeNull();
    }
  });
});
