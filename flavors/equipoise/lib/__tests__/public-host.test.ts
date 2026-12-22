import { describe, expect, it } from "vitest";

import { publicHost } from "../public-host";

describe("publicHost", () => {
  it("keeps a public host, without www", () => {
    expect(publicHost("https://www.example.dev/")).toBe("example.dev");
    expect(publicHost("https://example.dev")).toBe("example.dev");
  });

  it("drops local and private hosts, and junk", () => {
    for (const url of [
      "http://localhost:3000",
      "http://127.0.0.1:8080",
      "http://192.168.1.4",
      "http://10.0.0.2",
      "http://172.20.1.1",
      "http://studio.local",
      "http://[::1]:3000",
      "not a url",
    ]) {
      expect(publicHost(url)).toBeNull();
    }
  });
});
