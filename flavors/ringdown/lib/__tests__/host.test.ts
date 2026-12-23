import { describe, expect, it } from "vitest";

import { publicHost } from "../host";

describe("publicHost", () => {
  it("gives a public site's host, without www", () => {
    expect(publicHost("https://www.example.com/")).toBe("example.com");
    expect(publicHost("https://maker.example.org:443")).toBe(
      "maker.example.org"
    );
  });

  it("never shows a machine's own address", () => {
    for (const url of [
      "http://localhost:3000",
      "http://app.localhost",
      "http://printer.local",
      "http://127.0.0.1:3000",
      "http://[::1]:3000",
      "http://devbox:8080",
      "not a url",
      "",
    ]) {
      expect(publicHost(url)).toBeNull();
    }
  });
});
