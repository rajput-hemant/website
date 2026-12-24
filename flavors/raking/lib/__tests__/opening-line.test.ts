import { openingLine } from "@/flavors/raking/lib/collection";
import { describe, expect, it } from "vitest";

import { projects } from "@/content/fallback/projects";
import { richText } from "@/content/fallback/rich-text";
import { blockText } from "@/lib/data/sections";
import type { Project } from "@/lib/data/types";

const base = projects[0];

function withText(...paragraphs: string[]): Project {
  if (!base) throw new Error("no fallback project");
  return { ...base, sections: [], description: richText(...paragraphs) };
}

describe("openingLine", () => {
  it("is the first sentence of the first part, word for word", () => {
    const line = openingLine(
      withText("A first thing. A second thing.", "Another part.")
    );
    expect(line).toEqual({ heading: null, text: "A first thing." });
  });

  it("does not stop at a dot inside a word", () => {
    const line = openingLine(withText("Built on Next.js and Bun. Then more."));
    expect(line?.text).toBe("Built on Next.js and Bun.");
  });

  it("keeps the whole paragraph when it has no full stop", () => {
    expect(openingLine(withText("Still a work in progress"))?.text).toBe(
      "Still a work in progress"
    );
  });

  it("is null for a project with no text", () => {
    expect(openingLine(withText())).toBeNull();
  });

  it("comes from every fallback project's own description", () => {
    for (const project of projects) {
      const line = openingLine(project);
      expect(line).not.toBeNull();
      const all = project.description.map((b) => blockText(b)).join(" ");
      expect(all).toContain(line?.text ?? "∅");
    }
  });
});
