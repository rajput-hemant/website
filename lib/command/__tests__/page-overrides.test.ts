import { describe, expect, it } from "vitest";

import { pageSubtitle, withPageOverrides } from "../page-overrides";
import type { SearchIndex } from "../types";

const index: SearchIndex = {
  email: "a@b.dev",
  entries: [
    {
      id: "page:/work",
      title: "Work",
      subtitle: "Shared words",
      group: "Pages",
      href: "/work",
      keywords: [],
    },
    {
      id: "project:lipi",
      title: "Lipi",
      subtitle: "A project",
      group: "Projects",
      href: "/work",
      keywords: [],
    },
  ],
};

describe("pageSubtitle", () => {
  it("prefers the edition's description, else the shared one", () => {
    expect(pageSubtitle("/work", "Shared")).toBe("Shared");
    expect(
      pageSubtitle("/work", "Shared", { "/now": { description: "Now" } })
    ).toBe("Shared");
    expect(
      pageSubtitle("/work", "Shared", { "/work": { description: "Own" } })
    ).toBe("Own");
  });
});

describe("withPageOverrides", () => {
  it("returns the same index without overrides or changes", () => {
    expect(withPageOverrides(index)).toBe(index);
    expect(withPageOverrides(index, { "/now": { description: "x" } })).toBe(
      index
    );
    expect(
      withPageOverrides(index, { "/work": { description: "Shared words" } })
    ).toBe(index);
  });

  it("changes only page entries' subtitles", () => {
    const next = withPageOverrides(index, { "/work": { description: "Own" } });
    expect(next.entries[0]?.subtitle).toBe("Own");
    expect(next.entries[1]).toBe(index.entries[1]);
    expect(index.entries[0]?.subtitle).toBe("Shared words");
  });
});
