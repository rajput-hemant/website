import { describe, expect, it } from "vitest";

import { publicHost } from "../host";

describe("publicHost", () => {
  it("reads a public address as a reader would type it", () => {
    expect(publicHost("https://www.example.com/")).toBe("example.com");
    expect(publicHost("https://example.com/folio")).toBe("example.com/folio");
  });

  it("is null for local and broken addresses", () => {
    expect(publicHost("http://localhost:3000")).toBeNull();
    expect(publicHost("http://127.0.0.1:8080")).toBeNull();
    expect(publicHost("http://studio.local")).toBeNull();
    expect(publicHost("not a url")).toBeNull();
  });
});
