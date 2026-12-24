// @vitest-environment jsdom
import { afterEach, describe, expect, it } from "vitest";

import { liftOf } from "../lift";

const NS = "http://www.w3.org/2000/svg";

/** A slot with a wide and a tall drawing; only `shown` has a box. */
function slot(shown: "wide" | "tall") {
  const host = document.createElement("div");
  const poster = document.createElement("div");
  poster.dataset.scenePoster = "";
  host.append(poster);
  const kinds: readonly ("wide" | "tall")[] = ["wide", "tall"];
  for (const kind of kinds) {
    const svg = document.createElementNS(NS, "svg");
    svg.setAttribute(
      "viewBox",
      kind === "wide" ? "0 0 200 100" : "0 0 100 200"
    );
    for (const [event, d] of [
      ["1", `M0 0L${kind}`],
      ["1", "M1 1L2 2"],
      ["2", "M5 5L6 6"],
    ]) {
      const path = document.createElementNS(NS, "path");
      path.setAttribute("d", d ?? "");
      path.setAttribute("data-event", event ?? "");
      path.setAttribute("stroke-width", "2.5");
      svg.append(path);
    }
    const boxes = kind === shown ? [new DOMRect(0, 0, 10, 10)] : [];
    Object.defineProperty(svg, "getClientRects", {
      configurable: true,
      value: () => boxes,
    });
    poster.append(svg);
  }
  document.body.append(host);
  return host;
}

afterEach(() => document.body.replaceChildren());

describe("liftOf", () => {
  it("lifts the event's paths from the drawing on screen", () => {
    expect(liftOf(slot("tall"), 1)).toEqual({
      viewBox: "0 0 100 200",
      paths: [
        { d: "M0 0Ltall", w: "2.5" },
        { d: "M1 1L2 2", w: "2.5" },
      ],
    });
  });

  it("lifts nothing for an event with no tracks or a hidden drawing", () => {
    expect(liftOf(slot("wide"), 7)).toBeNull();
    const host = slot("wide");
    for (const svg of host.querySelectorAll("svg")) {
      Object.defineProperty(svg, "getClientRects", { value: () => [] });
    }
    expect(liftOf(host, 1)).toBeNull();
  });
});
