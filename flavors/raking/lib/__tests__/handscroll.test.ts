import {
  dropLead,
  leadPhrase,
  panelsInView,
  partReading,
  restingStops,
  stepStop,
} from "@/flavors/raking/lib/handscroll";
import { describe, expect, it } from "vitest";

// Six panels; the scroll can roll 2000px, so panels 5 and 6 share its end.
const stops = restingStops([0, 480, 960, 1400, 2100, 2600], 2000);

describe("the handscroll's stops", () => {
  it("holds every stop inside the travel", () => {
    expect(stops).toEqual([0, 480, 960, 1400, 2000, 2000]);
  });

  it("rolls back one stop at a time from the end", () => {
    const seen: number[] = [];
    let left = 2000;
    for (;;) {
      const next = stepStop(stops, left, -1);
      if (next === null) break;
      seen.push(next);
      left = next;
    }
    expect(seen).toEqual([1400, 960, 480, 0]);
  });

  it("unrolls one stop at a time to the end, then stops", () => {
    const seen: number[] = [];
    let left = 0;
    for (;;) {
      const next = stepStop(stops, left, 1);
      if (next === null) break;
      seen.push(next);
      left = next;
    }
    expect(seen).toEqual([480, 960, 1400, 2000]);
  });

  it("steps from where the scroll is, between stops too", () => {
    expect(stepStop(stops, 700, 1)).toBe(960);
    expect(stepStop(stops, 700, -1)).toBe(480);
    expect(stepStop(stops, 1999, 1)).toBeNull();
  });

  it("reads the panels in view, both of them at the end", () => {
    expect(panelsInView(stops, 0)).toEqual([0, 0]);
    expect(panelsInView(stops, 1400)).toEqual([3, 3]);
    expect(panelsInView(stops, 2000)).toEqual([4, 5]);
    expect(partReading([3, 3], 6)).toBe("Part 4 of 6");
    expect(partReading([4, 5], 6)).toBe("Parts 5 and 6 of 6");
    expect(partReading([3, 5], 6)).toBe("Parts 4 to 6 of 6");
  });
});

describe("a part's lead phrase", () => {
  const lead = (text: string) => leadPhrase(text)?.text ?? null;

  it("takes a short first clause whole", () => {
    expect(lead("It started life in Rust with Axum. Then more.")).toBe(
      "It started life in Rust with Axum"
    );
    expect(lead("A SaaS take on Notion: workspaces, folders and files")).toBe(
      "A SaaS take on Notion"
    );
    expect(lead("It is published on IzzyOnDroid. Currency support")).toBe(
      "It is published on IzzyOnDroid"
    );
  });

  it("takes the noun phrase a long sentence opens with", () => {
    expect(
      lead("A music streaming web app in the spirit of JioSaavn.com, with")
    ).toBe("A music streaming web app");
    expect(
      lead("An unofficial wrapper around JioSaavn covering songs, albums")
    ).toBe("An unofficial wrapper around JioSaavn");
    expect(
      lead("The source code for the projects I built while working through")
    ).toBe("The source code for the projects");
    expect(
      lead("The first version of my JioSaavn wrapper, written in Rust with")
    ).toBe("The first version of my JioSaavn wrapper");
  });

  it("falls back to a first clause up to a comma", () => {
    expect(lead("Next.js 14 and TypeScript, Valtio for state.")).toBe(
      "Next.js 14 and TypeScript"
    );
    expect(
      lead("It is built with Next.js 14 and TypeScript, styled with Tailwind")
    ).toBe("It is built with Next.js 14 and TypeScript");
  });

  it("never cuts mid-phrase: no phrase rather than a broken one", () => {
    expect(
      lead("Somewhere along the long and winding road we took the scenic path")
    ).toBeNull();
    expect(lead("   ")).toBeNull();
    expect(lead("Alone")).toBeNull();
    for (const text of [
      "A SaaS take on Notion: workspaces",
      "Next.js 14 and TypeScript, Valtio",
    ]) {
      expect(lead(text)).not.toMatch(/\u2026|[,.;:]$/);
    }
  });

  it("measures the phrase in the paragraph as written", () => {
    const text =
      "  A Flutter calculator following Google's Material Design, with modes.";
    const found = leadPhrase(text);
    expect(found?.text).toBe("A Flutter calculator");
    expect(text.slice(found?.length)).toBe(
      " following Google's Material Design, with modes."
    );
  });
});

describe("the paragraph after its lead", () => {
  it("drops the phrase across spans and keeps the marks", () => {
    const block = {
      _type: "block",
      children: [
        { _type: "span", text: "A SaaS ", marks: [] },
        { _type: "span", text: "take on Notion: workspaces", marks: ["em"] },
      ],
    };
    const rest = dropLead(block, "A SaaS take on Notion".length);
    expect(rest.children).toEqual([
      { _type: "span", text: ": workspaces", marks: ["em"] },
    ]);
    expect(block.children).toHaveLength(2);
  });
});
