// @vitest-environment jsdom
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import type { Question } from "@/lib/data/types";

import { Caseback } from "../caseback";

const question = (n: number, body: string): Question => ({
  id: `q${n}`,
  slug: `question-${n}`,
  by: "visitor",
  body,
  status: "published",
  replies: [],
  submittedAt: "2026-12-01T10:00:00Z",
  lastActivityAt: `2026-12-${String(20 - n).padStart(2, "0")}T10:00:00Z`,
});

// Fixture questions as the book holds them: newest first, short and long.
const fixture = [
  question(1, "How long did the movement take to model?"),
  question(
    2,
    "What made you choose a watch movement as the way to show a portfolio, and did you ever consider something simpler like a grid of cards instead?"
  ),
  question(3, "Hi!"),
  ...Array.from({ length: 6 }, (_, i) =>
    question(4 + i, `Question number ${4 + i} about the work on show here`)
  ),
];

const parse = (html: string) =>
  new DOMParser().parseFromString(html, "text/html");

describe("the caseback", () => {
  it("engraves the newest questions, one ring each, newest outermost", () => {
    const doc = parse(
      renderToStaticMarkup(<Caseback threads={fixture} total={42} />)
    );
    const links = [...doc.querySelectorAll("a.caseback-line")];
    expect(links).toHaveLength(6);
    expect(links.map((a) => a.getAttribute("href"))).toEqual(
      fixture.slice(0, 6).map((q) => `/ask/${q.slug}`)
    );
    const radii = [...doc.querySelectorAll("defs path")].map((p) =>
      Number((p.getAttribute("d") ?? "").split(" ")[1])
    );
    // The path starts at 50 - r: a smaller x is a larger ring.
    expect([...radii].sort((a, b) => a - b)).toEqual(radii);
  });

  it("keeps each full line for the measured fit, and an estimate without JS", () => {
    const doc = parse(
      renderToStaticMarkup(<Caseback threads={fixture} total={42} />)
    );
    const long = doc.querySelectorAll("text[data-fit]")[1];
    expect(long?.getAttribute("data-fit")).toContain("grid of cards");
    const estimate = long?.querySelector("textPath")?.textContent ?? "";
    expect(estimate.length).toBeGreaterThan(0);
    expect(estimate.length).toBeLessThan(
      (long?.getAttribute("data-fit") ?? "").length
    );
  });

  it("reads open, with empty rings, before any question is engraved", () => {
    const html = renderToStaticMarkup(<Caseback threads={[]} total={0} />);
    expect(html).toContain("Open");
    expect(html).toContain("NOTHING ENGRAVED YET");
    // One sample line, which takes the reader to the order form.
    const lines = [...parse(html).querySelectorAll("a.caseback-line")];
    expect(lines).toHaveLength(1);
    expect(lines[0]?.getAttribute("href")).toBe("#start");
    expect(lines[0]?.hasAttribute("data-focus-composer")).toBe(true);
    expect(lines[0]?.textContent).toContain("YOUR QUESTION HERE");
  });

  it("engraves no sample on a thread's own caseback", () => {
    const html = renderToStaticMarkup(
      <Caseback
        threads={[]}
        total={0}
        centre={{ figure: "0", caption: "replies" }}
      />
    );
    expect(html).not.toContain("YOUR QUESTION HERE");
  });
});
