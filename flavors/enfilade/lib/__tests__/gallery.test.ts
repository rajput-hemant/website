import {
  catalogueNumber,
  collections,
  exhibits,
  FORM_OF,
  FORMS,
  hangPlan,
  heightFor,
  kindOf,
  medium,
  patinaFor,
  practiceSince,
  roman,
  sideOf,
  spanLabel,
  wallTextTitle,
  workEncoding,
  workName,
  yearSpan,
} from "@/flavors/enfilade/lib/gallery";
import { describe, expect, it } from "vitest";

import { experience } from "@/content/fallback/experience";
import { projects } from "@/content/fallback/projects";
import { richText } from "@/content/fallback/rich-text";
import { splitSections } from "@/lib/data/sections";

describe("enfilade gallery model", () => {
  it("hangs every project once, numbered in catalogue order", () => {
    const all = exhibits(projects);
    expect(all).toHaveLength(projects.length);
    expect(all.map((e) => e.n)).toEqual(projects.map((_, i) => i + 1));
    for (const e of all) {
      expect(FORMS).toContain(e.form);
      expect(e.form).toBe(FORM_OF[kindOf(e.project.stack)]);
      expect(e.tools).toBe(Math.min(9, e.project.stack.length));
      expect(e.material).toBe(collections[e.project.status].material);
      expect(e.side).toBe(sideOf(e.n));
      expect(e.height).toBeGreaterThanOrEqual(4);
      expect(e.height).toBeLessThanOrEqual(9);
    }
  });

  it("alternates the walls, odd works on the left", () => {
    expect(sideOf(1)).toBe(-1);
    expect(sideOf(2)).toBe(1);
    expect(sideOf(3)).toBe(-1);
  });

  it("sets catalogue numbers and gallery numerals", () => {
    expect(catalogueNumber(3)).toBe("No. 03");
    expect(catalogueNumber(12)).toBe("No. 12");
    expect([1, 2, 4, 9, 14, 39].map(roman)).toEqual([
      "I",
      "II",
      "IV",
      "IX",
      "XIV",
      "XXXIX",
    ]);
    expect(roman(0)).toBe("");
  });

  it("writes a medium line as wall text does", () => {
    expect(medium([])).toBe("Mixed media");
    expect(medium(["Rust"])).toBe("Rust");
    expect(medium(["Go", "Rust", "Bun"])).toBe("Go, Rust and Bun");
  });

  it("labels the span of the show", () => {
    expect(spanLabel(null)).toBe("Undated");
    expect(spanLabel({ first: 2023, last: 2023 })).toBe("2023");
    expect(spanLabel({ first: 2022, last: 2025 })).toBe("2022 to 2025");
    const span = yearSpan(projects);
    if (span) expect(span.first).toBeLessThanOrEqual(span.last);
  });

  it("finds the first year of practice", () => {
    expect(practiceSince([])).toBeNull();
    const since = practiceSince(experience);
    expect(since).not.toBeNull();
  });

  it("lays the chronology on one axis, newest first", () => {
    const today = new Date(2026, 5, 15);
    const plan = hangPlan(experience, today);
    expect(plan.rows).toHaveLength(experience.length);
    for (const row of plan.rows) {
      expect(row.from).toBeGreaterThanOrEqual(0);
      expect(row.to).toBeLessThanOrEqual(1);
      expect(row.to).toBeGreaterThan(row.from);
      expect(row.current).toBe(row.role.endDate === undefined);
    }
    for (let i = 1; i < plan.rows.length; i++) {
      const prev = plan.rows[i - 1];
      const row = plan.rows[i];
      if (prev && row) {
        expect(prev.role.startDate >= row.role.startDate).toBe(true);
      }
    }
    for (const tick of plan.years) {
      expect(tick.at).toBeGreaterThanOrEqual(0);
      expect(tick.at).toBeLessThanOrEqual(1);
    }
  });
});

describe("wall text titles", () => {
  const section = (heading: string | undefined, ...texts: string[]) => {
    const [first] = splitSections(richText(...texts));
    if (!first) throw new Error("expected a section");
    return { ...first, heading };
  };

  it("keeps a heading, else takes the opening phrase, never more than it says", () => {
    expect(wallTextTitle(section("The stack", "Body."), 1)).toBe("The stack");
    expect(
      wallTextTitle(
        section(undefined, "A music player for the web, built on my API."),
        1
      )
    ).toBe("A music player for the web");
    expect(
      wallTextTitle(
        section(
          undefined,
          "One two three four five six seven eight nine ten eleven."
        ),
        2
      )
    ).toBe("One two three four five six…");
    expect(wallTextTitle(section(undefined, "Short"), 3)).toBe("Short");
    expect(
      wallTextTitle(
        section(undefined, "A music streaming web app in Next.js with a queue"),
        4
      )
    ).toBe("A music streaming web app…");
  });
});

describe("what a work encodes", () => {
  it("names the work by its form and cast", () => {
    expect(workName({ form: "ring", material: "plaster" })).toBe(
      "a ring in plaster"
    );
    expect(workName({ form: "orb", material: "frame" })).toBe(
      "an orb, an open frame"
    );
  });

  it("says in words what each work encodes, nothing more", () => {
    const all = exhibits(projects);
    for (const exhibit of all) {
      const text = workEncoding(exhibit, all);
      const meaning = collections[exhibit.project.status].meaning.toLowerCase();
      expect(text).toContain(`because it is ${meaning}`);
      expect(text).toContain(exhibit.form);
      expect(text).toContain(exhibit.kind);
      expect(text).toMatch(/\w+ tools?|no stack listed/);
      if (exhibit.project.year !== null)
        expect(text).toContain(String(exhibit.project.year));
      expect(text).not.toContain("\u2014");
    }
  });

  it("reads a project's kind from its stack alone", () => {
    expect(kindOf(["Next.js", "Supabase", "Tailwind CSS"])).toBe("web app");
    expect(kindOf(["TypeScript", "Hono", "Bun"])).toBe("API");
    expect(kindOf(["Rust", "Axum"])).toBe("API");
    expect(kindOf(["Qwik", "TypeScript"])).toBe("website");
    expect(kindOf(["VitePress", "Rust"])).toBe("docs site");
    expect(kindOf(["Three.js", "Vite"])).toBe("3D piece");
    expect(kindOf(["Flutter", "Dart"])).toBe("mobile app");
    expect(kindOf(["CLI", "LLMs"])).toBe("command-line tool");
    expect(kindOf([])).toBe("work");
    expect(kindOf(["COBOL"])).toBe("work");
  });

  it("spreads height across the hang's real stacks, and age as patina", () => {
    const range = { min: 2, max: 8 };
    expect(heightFor(2, range)).toBe(4);
    expect(heightFor(8, range)).toBe(9);
    expect(heightFor(5, range)).toBe(7);
    expect(heightFor(3, { min: 3, max: 3 })).toBe(6);
    const span = { first: 2022, last: 2025 };
    expect(patinaFor(2025, span)).toBe(0);
    expect(patinaFor(2022, span)).toBe(9);
    expect(patinaFor(2024, span)).toBe(3);
    expect(patinaFor(null, span)).toBe(0);
    expect(patinaFor(2024, null)).toBe(0);
  });

  it("stands the hang's longest stack tallest and its shortest lowest", () => {
    const all = exhibits(projects);
    const sizes = all.map((e) => e.project.stack.length);
    const tallest = all.filter(
      (e) => e.project.stack.length === Math.max(...sizes)
    );
    const lowest = all.filter(
      (e) => e.project.stack.length === Math.min(...sizes)
    );
    for (const e of tallest) expect(e.height).toBe(9);
    for (const e of lowest) expect(e.height).toBe(4);
  });
});
