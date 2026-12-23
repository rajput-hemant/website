import {
  faceOf,
  readingsOf,
  sectionText,
  sentencesOf,
  toolsNamed,
} from "@/flavors/benchlight/lib/reading";
import { describe, expect, it } from "vitest";

import type { ProjectSection } from "@/lib/data/types";

const section = (
  id: string,
  text: string,
  heading?: string
): ProjectSection => ({
  id,
  ...(heading !== undefined ? { heading } : {}),
  body: [
    {
      _type: "block",
      _key: id,
      style: "normal",
      markDefs: [],
      children: [{ _type: "span", _key: `${id}s`, text, marks: [] }],
    },
  ],
});

describe("the two readings of a job", () => {
  it("reads headings first", () => {
    expect(faceOf(section("a", "anything", "Approach"))).toBe("off");
    expect(faceOf(section("b", "built with Rust", "Result"))).toBe("on");
    expect(faceOf(section("c", "anything", "Notes"))).toBe("on");
  });

  it("reads a heading that names neither by its text", () => {
    const stack = ["Next.js", "Valtio"];
    expect(
      faceOf(
        section("a", "Next.js 14 and Valtio for state.", "Further notes"),
        stack
      )
    ).toBe("off");
    expect(faceOf(section("b", "People loved it.", "Further notes"))).toBe(
      "on"
    );
  });

  it("counts the project's own tools, in their own case", () => {
    expect(toolsNamed("Rust, Go and Java", ["Rust", "Go", "Java"])).toBe(3);
    expect(toolsNamed("ready to go", ["Go"])).toBe(0);
    expect(toolsNamed("C++ and Next.js", ["C++", "Next.js"])).toBe(2);
  });

  it("splits sentences without breaking a dotted name", () => {
    expect(sentencesOf("Built on Next.js 14. It works. Really")).toEqual([
      "Built on Next.js 14.",
      "It works.",
      "Really",
    ]);
  });

  it("reads the making from a section's text when it has no heading", () => {
    expect(
      faceOf(section("a", "It is built with Next.js 14 and TypeScript."))
    ).toBe("off");
    expect(faceOf(section("b", "A music streaming web app."))).toBe("on");
  });

  it("keeps order and never leaves the lit reading empty", () => {
    const a = section("a", "A music app.");
    const b = section("b", "It is built with Next.js.");
    const c = section("c", "Written in Rust.");
    expect(readingsOf([a, b])).toEqual({ off: [b], on: [a] });
    expect(readingsOf([b, c])).toEqual({ off: [c], on: [b] });
    expect(readingsOf([])).toEqual({ off: [], on: [] });
  });

  it("divides a paragraph that tells both, in its own words and order", () => {
    const stack = ["Hono", "Bun"];
    const p = section(
      "p",
      "An unofficial wrapper for songs and albums. It uses Hono's RegExpRouter and runs on Bun. People use it daily."
    );
    const { on, off } = readingsOf([p], stack);
    const text = (s: readonly ProjectSection[]) => s.map(sectionText);
    expect(text(on)).toEqual([
      "An unofficial wrapper for songs and albums.",
      "People use it daily.",
    ]);
    expect(text(off)).toEqual(["It uses Hono's RegExpRouter and runs on Bun."]);
    expect(new Set([...on, ...off].map((x) => x.id)).size).toBe(3);
  });

  it("keeps a paragraph with a link or a mark whole", () => {
    const linked: ProjectSection = {
      id: "l",
      body: [
        {
          _type: "block",
          _key: "l",
          style: "normal",
          markDefs: [{ _type: "link", _key: "m", href: "https://x.test" }],
          children: [
            { _type: "span", _key: "a", text: "A thing. ", marks: [] },
            {
              _type: "span",
              _key: "b",
              text: "Built with Rust.",
              marks: ["m"],
            },
          ],
        },
      ],
    };
    expect(readingsOf([linked])).toEqual({ off: [], on: [linked] });
  });

  it("reads the story's first sentence lit: it says what the thing is", () => {
    const first = section("f", "It is built with Rust and Go.");
    expect(readingsOf([first], ["Rust", "Go"]).on).toEqual([first]);
  });
});
