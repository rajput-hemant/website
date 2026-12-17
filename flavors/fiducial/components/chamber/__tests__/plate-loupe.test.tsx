// @vitest-environment jsdom
import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { EventSource } from "@/flavors/fiducial/lib/chamber/events";
import { eventItem } from "@/flavors/fiducial/lib/chamber/model";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { PlateLoupe } from "../chamber-plate";

const sources: EventSource[] = [
  {
    slug: "a",
    name: "Alpha",
    status: "active",
    year: 2022,
    stack: 4,
    featured: true,
  },
  {
    slug: "b",
    name: "Beta",
    status: "archived",
    year: 2023,
    stack: 7,
    featured: false,
  },
  {
    slug: "c",
    name: "Gamma",
    status: "maintained",
    year: 2024,
    stack: 2,
    featured: false,
  },
];

function render() {
  const host = document.createElement("div");
  host.innerHTML = renderToStaticMarkup(
    <PlateLoupe sources={sources} idPrefix="t" view={4} />
  );
  const root = host.firstElementChild;
  if (!root) throw new Error("nothing rendered");
  return root;
}

describe("PlateLoupe", () => {
  it("is a still drawing: never the scene's slot, never printed, hidden from readers", () => {
    const root = render();
    expect(root.querySelector("[data-scene-slot], [data-scene-board]")).toBe(
      null
    );
    expect(root.hasAttribute("data-scene-board")).toBe(false);
    expect(root.getAttribute("data-print")).toBe("hide");
    expect(root.getAttribute("aria-hidden")).toBe("true");
  });

  it("carries a mark, a pencil loop and a tag for every event, for the page hover", () => {
    const root = render();
    sources.forEach((_, i) => {
      const marks = root.querySelectorAll(
        `.fd-mark[data-scene-item="${eventItem(i)}"]`
      );
      // The leader and loop, and the circled figure.
      expect(marks).toHaveLength(2);
    });
    expect(root.querySelectorAll(".fd-pencil")).toHaveLength(sources.length);
    // Chosen by nothing on its own: only the page's hover marks it.
    expect(root.querySelector("[data-focus]")).toBe(null);
  });

  it("strokes the pencil in drawing units, so pathLength dashes the whole loop", () => {
    const root = render();
    const svg = root.querySelector("svg[data-shape]");
    expect(svg?.getAttribute("data-shape")).toBe("tall");
    for (const ring of root.querySelectorAll(".fd-pencil")) {
      expect(ring.getAttribute("pathLength")).toBe("1");
      expect(ring.getAttribute("vector-effect")).toBe(null);
    }
    const css = readFileSync(
      join(process.cwd(), "flavors/fiducial/styles.css"),
      "utf8"
    );
    const rule = /\.fd-pencil \{([^}]*)\}/.exec(css)?.[1] ?? "";
    expect(rule).toContain("stroke-dasharray: 1 1");
    expect(rule).not.toContain("vector-effect");
  });
});
