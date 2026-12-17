import type {
  RichText as CmsRichText,
  PROJECTS_QUERY_RESULT,
} from "@/sanity.types";
import type { PortableTextBlock } from "@portabletext/react";
import { describe, expect, it } from "vitest";

import { projects as fallbackProjects } from "@/content/fallback/projects";
import { paragraph, richText } from "@/content/fallback/rich-text";

import { mapProject } from "../projects";
import {
  blockText,
  projectFigures,
  projectSections,
  splitSections,
  withSectionIds,
} from "../sections";
import type { Project, RichText } from "../types";

function heading(text: string, key: string, style = "h2"): PortableTextBlock {
  return {
    _type: "block",
    _key: key,
    style,
    markDefs: [],
    children: [{ _type: "span", _key: `${key}s0`, text, marks: [] }],
  };
}

function bullet(text: string, key: string): PortableTextBlock {
  return {
    _type: "block",
    _key: key,
    style: "normal",
    listItem: "bullet",
    level: 1,
    markDefs: [],
    children: [{ _type: "span", _key: `${key}s0`, text, marks: [] }],
  };
}

const texts = (body: RichText) => body.map(blockText);

describe("splitSections", () => {
  it("returns nothing for empty text", () => {
    expect(splitSections([])).toEqual([]);
  });

  it("splits a fallback description at its paragraphs, keeping every block", () => {
    for (const project of fallbackProjects) {
      const sections = splitSections(project.description);
      expect(sections).toHaveLength(project.description.length);
      expect(sections.flatMap((section) => section.body)).toEqual(
        project.description
      );
      for (const section of sections) {
        expect(section.heading).toBeUndefined();
        expect(section.id).toMatch(/^section-[a-z0-9-]+$/);
      }
    }
  });

  it("names paragraph sections by their block keys, stably", () => {
    const description = richText("First, with **bold**.", "Second.");
    const first = splitSections(description);
    expect(first.map((section) => section.id)).toEqual([
      `section-${description[0]?._key}`,
      `section-${description[1]?._key}`,
    ]);
    expect(splitSections(description)).toEqual(first);
  });

  it("keeps list items with the paragraph that introduces them", () => {
    const description = [
      paragraph("It does three things:", 0),
      bullet("plays", "b1"),
      bullet("queues", "b2"),
      paragraph("Then it stops.", 1),
    ];
    const sections = splitSections(description);
    expect(sections.map((section) => texts(section.body))).toEqual([
      ["It does three things:", "plays", "queues"],
      ["Then it stops."],
    ]);
  });

  it("gives a leading list its own section", () => {
    const sections = splitSections([bullet("one", "b1"), paragraph("After.")]);
    expect(sections.map((section) => texts(section.body))).toEqual([
      ["one"],
      ["After."],
    ]);
  });

  it("splits at headings, with any intro as a section without a heading", () => {
    const description = [
      paragraph("Intro.", 0),
      heading("Problem", "h1k"),
      paragraph("It was slow.", 1),
      heading("Approach", "h2k", "h3"),
      paragraph("Cache it.", 2),
      bullet("in memory", "b1"),
      heading("Result", "h3k"),
    ];
    const sections = splitSections(description);
    expect(
      sections.map(({ id, heading: title, body }) => ({
        id,
        title,
        body: texts(body),
      }))
    ).toEqual([
      {
        id: `section-${description[0]?._key}`,
        title: undefined,
        body: ["Intro."],
      },
      { id: "problem", title: "Problem", body: ["It was slow."] },
      { id: "approach", title: "Approach", body: ["Cache it.", "in memory"] },
      { id: "result", title: "Result", body: [] },
    ]);
  });

  it("makes repeated heading ids unique without colliding", () => {
    const sections = splitSections([
      heading("Notes", "a"),
      heading("Notes 2", "b"),
      heading("Notes", "c"),
    ]);
    expect(sections.map((section) => section.id)).toEqual([
      "notes",
      "notes-2",
      "notes-3",
    ]);
  });

  it("never invents a heading for an empty heading block", () => {
    const sections = splitSections([
      heading("   ", "empty"),
      paragraph("Body.", 0),
    ]);
    expect(sections).toHaveLength(1);
    expect(sections[0]?.heading).toBeUndefined();
    expect(sections[0]?.id).toBe("section-empty");
  });

  it("falls back to positions when blocks have no keys", () => {
    const keyless: RichText = [
      { _type: "block", style: "normal", children: [] },
      { _type: "block", style: "normal", children: [] },
    ];
    expect(splitSections(keyless).map((section) => section.id)).toEqual([
      "section-1",
      "section-2",
    ]);
  });
});

describe("withSectionIds", () => {
  it("slugs headings, accents and punctuation included", () => {
    expect(
      withSectionIds([
        { heading: "Résumé & results!", body: [] },
        { key: "AbC_1", body: [] },
      ]).map((section) => section.id)
    ).toEqual(["resume-results", "section-abc-1"]);
  });
});

type ProjectResult = PROJECTS_QUERY_RESULT[number];

function result(overrides: Partial<ProjectResult> = {}): ProjectResult {
  return {
    _id: "project-lipi",
    slug: "lipi",
    name: "Lipi",
    tagline: "",
    description: cms("Only paragraph.", "d1"),
    image: null,
    stack: null,
    github: null,
    live: null,
    featured: null,
    status: null,
    year: null,
    sections: null,
    figures: null,
    ...overrides,
  };
}

/** A block as the generated Sanity types describe it. */
function cms(text: string, key: string): CmsRichText {
  return [
    {
      _type: "block",
      _key: key,
      style: "normal",
      markDefs: [],
      children: [{ _type: "span", _key: `${key}s`, text, marks: [] }],
    },
  ];
}

describe("authored sections and figures", () => {
  it("leaves both off a project that has none, so its shape is unchanged", () => {
    const project = mapProject(result({ sections: [], figures: [] }));
    expect("sections" in project).toBe(false);
    expect("figures" in project).toBe(false);
    expect(projectSections(project)).toEqual(
      splitSections(project.description)
    );
    expect(projectFigures(project)).toEqual([]);
  });

  it("prefers authored sections, skipping ones without a heading", () => {
    const project: Project = mapProject(
      result({
        sections: [
          { _key: "k1", heading: " Problem ", body: cms("Slow.", "b1") },
          { _key: "k2", heading: null, body: cms("Orphan.", "b2") },
          { _key: "k3", heading: "Result", body: null },
        ],
      })
    );
    expect(projectSections(project)).toEqual([
      { id: "problem", heading: "Problem", body: cms("Slow.", "b1") },
      { id: "result", heading: "Result", body: [] },
    ]);
  });

  it("maps figures with a resolvable image and drops the rest", () => {
    const asset = {
      _id: "image-abc-800x600-png",
      url: null,
      metadata: { lqip: null, dimensions: { width: 800, height: 600 } },
    };
    const project = mapProject(
      result({
        figures: [
          {
            _key: "f1",
            caption: "The queue",
            alt: "A queue",
            asset,
            crop: null,
            hotspot: null,
          },
          {
            _key: "f2",
            caption: " ",
            alt: "Plain",
            asset,
            crop: null,
            hotspot: null,
          },
          {
            _key: "f3",
            caption: "Missing",
            alt: null,
            asset: null,
            crop: null,
            hotspot: null,
          },
        ],
      })
    );
    const figures = projectFigures(project);
    expect(
      figures.map(({ id, caption, image }) => ({
        id,
        caption,
        alt: image.alt,
        w: image.width,
      }))
    ).toEqual([
      { id: "f1", caption: "The queue", alt: "A queue", w: 800 },
      { id: "f2", caption: undefined, alt: "Plain", w: 800 },
    ]);
  });
});
