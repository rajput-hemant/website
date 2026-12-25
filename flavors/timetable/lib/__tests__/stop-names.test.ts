import { describe, expect, it } from "vitest";

import { calledAt, callingPoints, firstMention, stopName } from "../stop-names";

const para = (text: string) => ({
  _type: "block",
  _key: text.slice(0, 4),
  style: "normal",
  markDefs: [],
  children: [{ _type: "span", _key: "s", text, marks: [] }],
});

describe("stopName", () => {
  it("uses the heading when there is one", () => {
    expect(stopName({ heading: "Offline", body: [para("x")] }, 3)).toBe(
      "Offline"
    );
  });

  it("names unheaded sections for their part in the ride, not a cut-off sentence", () => {
    const stack = ["Next.js", "TypeScript", "Tailwind CSS"];
    const intro = { body: [para("A music streaming web app with playlists.")] };
    const built = {
      body: [
        para(
          "It is built with Next.js 14 and TypeScript, styled with Tailwind CSS."
        ),
      ],
    };
    const later = { body: [para("It is published on IzzyOnDroid.")] };
    expect(stopName(intro, 0, stack)).toBe("Boarding");
    expect(stopName(built, 1, stack)).toBe("The stack");
    expect(stopName(later, 2, stack)).toBe("Down the line");
    // One tool named in passing is not the stack.
    expect(
      stopName({ body: [para("I ported it to TypeScript.")] }, 1, stack)
    ).toBe("Down the line");
  });

  it("never invents a name for a section without words", () => {
    expect(stopName({ body: [] }, 0)).toBe("Boarding");
    expect(stopName({ body: [] }, 2)).toBe("Down the line");
  });
});

describe("firstMention", () => {
  it("finds a whole tool name, case ignored", () => {
    expect(firstMention("Built with Next.js 14", "Next.js")).toBe(11);
    expect(firstMention("built with next.js", "Next.js")).toBe(11);
    expect(firstMention("A Rustacean wrote it", "Rust")).toBe(-1);
    expect(firstMention("C++ and C", "C++")).toBe(0);
    expect(firstMention("anything", "")).toBe(-1);
  });
});

describe("callingPoints and calledAt", () => {
  const sections = [
    { body: [para("A web app on Supabase.")] },
    { body: [para("Built with Next.js and Supabase, then Drizzle.")] },
  ];
  const stack = ["Next.js", "Supabase", "Drizzle", "Jotai"];
  const points = callingPoints(sections, stack);

  it("records where the ride first names each stop", () => {
    expect(points[0]?.section).toBe(1);
    expect(points[1]).toEqual({ section: 0, at: 13 / 22 });
    expect(points[2]?.section).toBe(1);
    expect(points[3]).toBeNull();
  });

  it("lights stops as the reader reaches the words that name them", () => {
    expect(calledAt(points, -1, 0, false)).toEqual([
      false,
      false,
      false,
      false,
    ]);
    expect(calledAt(points, 0, 0.5, false)).toEqual([
      false,
      false,
      false,
      false,
    ]);
    expect(calledAt(points, 0, 0.7, false)).toEqual([
      false,
      true,
      false,
      false,
    ]);
    expect(calledAt(points, 1, 0.5, false)).toEqual([true, true, false, false]);
    expect(calledAt(points, 1, 0.9, false)).toEqual([true, true, true, false]);
    expect(calledAt(points, 1, 1, true)).toEqual([true, true, true, true]);
  });
});
