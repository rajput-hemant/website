import { describe, expect, it } from "vitest";

import { publicHost } from "../public-host";

describe("publicHost", () => {
  it("keeps a public host, without www", () => {
    expect(publicHost("https://www.example.dev/")).toBe("example.dev");
    expect(publicHost("https://portfolio.example.co.uk")).toBe(
      "portfolio.example.co.uk"
    );
  });

  it("drops local and private addresses", () => {
    for (const url of [
      "http://localhost:3000",
      "http://127.0.0.1:3000",
      "http://192.168.1.4",
      "http://[::1]:3000",
      "http://box.local",
      "http://app.internal",
      "not a url",
    ]) {
      expect(publicHost(url)).toBeNull();
    }
  });
});
