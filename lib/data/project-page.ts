import type { Metadata } from "next";

import { getProjects } from "@/lib/data";
import type { Project } from "@/lib/data/types";
import { pageMetadata } from "@/lib/metadata";

import { projectFigures, projectSections } from "./sections";

export async function projectStaticParams(): Promise<{ slug: string }[]> {
  const projects = await getProjects();
  return projects.map(({ slug }) => ({ slug }));
}

export async function projectMetadata(slug: string): Promise<Metadata> {
  const project = (await getProjects()).find((item) => item.slug === slug);
  if (!project) return {};
  return pageMetadata({
    title: project.name,
    description: project.tagline,
    path: `/projects/${project.slug}`,
  });
}

export async function loadProjectPage(
  slug: string,
  order?: (projects: Project[]) => Project[]
): Promise<{
  project: Project;
  projects: Project[];
  index: number;
  previous: Project | undefined;
  next: Project | undefined;
} | null> {
  const source = await getProjects();
  const projects = order ? order(source) : source;
  const index = projects.findIndex((item) => item.slug === slug);
  const project = projects[index];
  if (!project) return null;
  return {
    project,
    projects,
    index,
    previous: projects[index - 1],
    next: projects[index + 1],
  };
}

/**
 * {@link loadProjectPage} plus the project's story in parts: its authored
 * `sections` when present, else its description split at headings or
 * paragraphs, and its authored figures (or none).
 */
export async function loadProjectShowcase(
  slug: string,
  order?: (projects: Project[]) => Project[]
) {
  const page = await loadProjectPage(slug, order);
  if (!page) return null;
  return {
    ...page,
    sections: projectSections(page.project),
    figures: projectFigures(page.project),
  };
}
