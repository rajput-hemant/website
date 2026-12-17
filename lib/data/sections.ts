import type { PortableTextBlock } from "@portabletext/react";

import type { Figure, Project, ProjectSection, RichText } from "./types";

const HEADING_STYLE = /^h[1-6]$/;

function isHeading(block: PortableTextBlock): boolean {
  return typeof block.style === "string" && HEADING_STYLE.test(block.style);
}

/** The block's plain text: its spans joined, trimmed. */
export function blockText(block: PortableTextBlock): string {
  let text = "";
  for (const child of block.children) {
    if (child._type === "span" && typeof child.text === "string") {
      text += child.text;
    }
  }
  return text.trim();
}

function slugify(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export type SectionDraft = {
  heading?: string | undefined;
  /** A stable key to name the section by when it has no heading (a block or array `_key`). */
  key?: string | undefined;
  body: RichText;
};

/**
 * Gives each section a stable id: the heading's slug, else
 * `section-<key>`, else `section-<position>`, made unique in order with
 * `-2`, `-3`.
 */
export function withSectionIds(drafts: SectionDraft[]): ProjectSection[] {
  const used = new Set<string>();
  return drafts.map(({ heading, key, body }, index) => {
    const fromHeading = heading ? slugify(heading) : "";
    const fromKey = key ? slugify(key) : "";
    const base =
      fromHeading || (fromKey ? `section-${fromKey}` : `section-${index + 1}`);
    let id = base;
    for (let n = 2; used.has(id); n++) id = `${base}-${n}`;
    used.add(id);
    return heading === undefined ? { id, body } : { id, heading, body };
  });
}

/**
 * Splits a project's rich text into ordered sections, never inventing text.
 *
 * - With heading blocks (`h1` to `h6`), each heading opens a section whose
 *   `heading` is the heading's text and whose `body` is every block up to the
 *   next heading. Blocks before the first heading form a leading section
 *   without a heading.
 * - Without headings, each paragraph is a section without a heading; list
 *   items stay with the paragraph that introduces them (or form their own
 *   section when the text opens with a list).
 *
 * Ids are stable: the heading's slug, else `section-<first block key>`, else
 * `section-<position>`, deduplicated with `-2`, `-3`.
 */
export function splitSections(description: RichText): ProjectSection[] {
  const drafts: SectionDraft[] = [];
  const hasHeadings = description.some(isHeading);

  if (hasHeadings) {
    let heading: string | undefined;
    let headingBlock: PortableTextBlock | undefined;
    let body: RichText = [];
    let open = false;
    const flush = () => {
      if (!open) return;
      if (heading === undefined && body.length === 0) return;
      drafts.push({ heading, key: (headingBlock ?? body[0])?._key, body });
    };
    for (const block of description) {
      if (isHeading(block)) {
        flush();
        const text = blockText(block);
        heading = text || undefined;
        headingBlock = block;
        body = [];
        open = true;
        continue;
      }
      if (!open) {
        open = true;
        heading = undefined;
        headingBlock = undefined;
      }
      body.push(block);
    }
    flush();
  } else {
    let body: RichText = [];
    const flush = () => {
      if (body.length === 0) return;
      drafts.push({ key: body[0]?._key, body });
      body = [];
    };
    for (const block of description) {
      const listItem =
        typeof block.listItem === "string" && block.listItem !== "";
      if (!listItem) flush();
      body.push(block);
    }
    flush();
  }

  return withSectionIds(drafts);
}

/** The project's authored sections when it has any, else its description split by {@link splitSections}. */
export function projectSections(project: Project): ProjectSection[] {
  return project.sections && project.sections.length > 0
    ? project.sections
    : splitSections(project.description);
}

/** The project's figures, or none. */
export function projectFigures(project: Project): Figure[] {
  return project.figures ?? [];
}
