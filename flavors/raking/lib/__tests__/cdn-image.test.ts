import { describe, expect, it } from "vitest";

import { cdnSrcSet } from "../cdn-image";

describe("cdnSrcSet", () => {
  it("offers the CDN's widths, keeping the image's own query", () => {
    const { srcSet } = cdnSrcSet(
      "https://cdn.sanity.io/images/p/d/a.jpg?fit=max"
    );
    expect(srcSet?.split(", ")).toHaveLength(5);
    expect(srcSet).toContain("fit=max&w=640&auto=format 640w");
  });

  it("leaves any other host, or no URL, as written", () => {
    expect(cdnSrcSet("https://example.com/a.jpg")).toEqual({});
    expect(cdnSrcSet("/a.jpg")).toEqual({});
  });
});
