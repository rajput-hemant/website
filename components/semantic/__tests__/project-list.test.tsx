import * as React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { projects } from "@/content/fallback/projects";

import {
  projectHref,
  projectItemId,
  ProjectList,
} from "../showcase/project-list";

describe("ProjectList", () => {
  it("server renders an ordered list of links with stable hooks", () => {
    const html = renderToStaticMarkup(<ProjectList projects={projects} />);
    expect(
      html.startsWith('<ol id="projects" data-project-list="" data-count="')
    ).toBe(true);
    for (const [index, project] of projects.entries()) {
      expect(html).toContain(`id="${projectItemId(project.slug)}"`);
      expect(html).toContain(`data-index="${index}"`);
      expect(html).toContain(`href="${projectHref(project.slug)}"`);
      expect(html).toContain(`data-status="${project.status}"`);
    }
    expect(html.match(/<li /g)).toHaveLength(projects.length);
  });

  it("renders name, tagline, year and status as text, in order", () => {
    const [first] = projects;
    if (!first) throw new Error("fallback projects are empty");
    const html = renderToStaticMarkup(
      <ProjectList
        projects={[first]}
        classNames={{ name: "n" }}
        statusLabel={(status) => `status:${status}`}
        renderExtra={(project) => <small>{project.stack.length}</small>}
      />
    );
    const text = html.replace(/<[^>]+>/g, "");
    expect(text).toBe(
      `${first.name} ${first.tagline} ${first.year} status:${first.status}${first.stack.length}`
    );
    expect(html).toContain('class="n"');
  });
});
