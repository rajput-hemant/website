import * as React from "react";
import Link from "next/link";

import { projectStatusLabels } from "@/lib/data/labels";
import type { Project, ProjectStatus } from "@/lib/data/types";

/** The id of a project's list item, also its `#` target on the index. */
export const projectItemId = (slug: string) => `project-${slug}`;

/** The detail URL every edition links a project to. */
export const projectHref = (slug: string) => `/projects/${slug}`;

export type ProjectListClassNames = {
  item?: string | undefined;
  link?: string | undefined;
  name?: string | undefined;
  tagline?: string | undefined;
  year?: string | undefined;
  status?: string | undefined;
};

export type ProjectListProps = {
  projects: readonly Project[];
  /** The `<ol>`'s id; the presentation layer finds the list by it. */
  id?: string | undefined;
  /** Names the list for assistive tech when the page has more than one. */
  label?: string | undefined;
  className?: string | undefined;
  classNames?: ProjectListClassNames | undefined;
  /** Passed to each `Link`, for example `["nav-forward"]` (see `view-transition.tsx`). */
  transitionTypes?: string[] | undefined;
  /** The status text; the shared labels by default. */
  statusLabel?: ((status: ProjectStatus) => string) | undefined;
  /** Extra content inside each item, after the link (a thumbnail, a stack line). */
  renderExtra?:
    ((project: Project, index: number) => React.ReactNode) | undefined;
};

/**
 * The one semantic projects index every edition starts from: an ordered list
 * of links with name, tagline, year and status, server rendered and unstyled.
 * It is the first paint, the screen reader page and the no-WebGL page; a
 * presentation layer arranges, replaces or drives it through these hooks:
 *
 * - `ol[data-project-list]` with `data-count`;
 * - `li[data-project]` with `id="project-<slug>"`, `data-slug`, `data-index`,
 *   `data-status`, `data-year` and `data-featured` when featured;
 * - `a[data-project-link]` and `[data-project-name|tagline|year|status]`.
 */
export function ProjectList({
  projects,
  id = "projects",
  label,
  className,
  classNames = {},
  transitionTypes,
  statusLabel = (status) => projectStatusLabels[status],
  renderExtra,
}: ProjectListProps) {
  return (
    <ol
      id={id}
      className={className}
      aria-label={label}
      data-project-list=""
      data-count={projects.length}
    >
      {projects.map((project, index) => (
        <li
          key={project.id}
          id={projectItemId(project.slug)}
          className={classNames.item}
          data-project=""
          data-slug={project.slug}
          data-index={index}
          data-status={project.status}
          data-year={project.year ?? undefined}
          data-featured={project.featured ? "" : undefined}
        >
          <Link
            href={projectHref(project.slug)}
            className={classNames.link}
            data-project-link=""
            {...(transitionTypes ? { transitionTypes } : {})}
          >
            <span className={classNames.name} data-project-name="">
              {project.name}
            </span>{" "}
            <span className={classNames.tagline} data-project-tagline="">
              {project.tagline}
            </span>{" "}
            {project.year !== null ? (
              <>
                <span className={classNames.year} data-project-year="">
                  {project.year}
                </span>{" "}
              </>
            ) : null}
            <span className={classNames.status} data-project-status="">
              {statusLabel(project.status)}
            </span>
          </Link>
          {renderExtra?.(project, index)}
        </li>
      ))}
    </ol>
  );
}
