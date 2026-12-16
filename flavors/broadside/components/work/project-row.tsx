import Link from "next/link";
import { pad2, plateItem } from "@/flavors/broadside/lib/plates";
import { cn } from "@/flavors/broadside/lib/utils";

import { projectStatusLabels } from "@/lib/data/labels";
import type { Project } from "@/lib/data/types";

/**
 * One project in an index: its number, its name set large, a line about it
 * and the facts in the margin. Pointing at the row (or focusing it) makes
 * the sheet print this project's plate.
 */
export function ProjectRow({
  project,
  index,
  className,
}: {
  project: Project;
  /** Zero-based position in the full catalogue, so the number matches its plate. */
  index: number;
  className?: string;
}) {
  return (
    <li className={className}>
      <Link
        href={`/projects/${project.slug}`}
        data-scene-item={plateItem(project.slug)}
        data-cursor="View"
        className="row group grid grid-cols-[2.75rem_minmax(0,1fr)] items-start gap-x-4 border-t border-line-strong py-6 sm:grid-cols-[3.25rem_minmax(0,1fr)_auto] sm:gap-x-6 lg:py-8"
      >
        <span
          aria-hidden
          className="row-n mt-1.5 inline-flex h-7 w-fit items-center justify-center rounded-full px-2.5 figure text-[0.75rem] shadow-[inset_0_0_0_1px_var(--color-line-strong)]"
        >
          {pad2(index + 1)}
        </span>
        <span className="min-w-0">
          <h3 className="row-title text-h3 [overflow-wrap:anywhere]">
            {project.name}
          </h3>
          <span className="mt-2 block max-w-[52ch] text-soft">
            {project.tagline}
          </span>
          {project.stack.length > 0 ? (
            <span className="mt-3 flex flex-wrap gap-x-4 gap-y-1 meta">
              {project.stack.slice(0, 5).map((item) => (
                <span key={item}>{item}</span>
              ))}
            </span>
          ) : null}
        </span>
        <span
          className={cn(
            "col-start-2 mt-3 flex gap-x-4 meta sm:col-start-3 sm:mt-2 sm:grid sm:justify-items-end sm:text-right"
          )}
        >
          <span>{project.year ?? "Undated"}</span>
          <span>{projectStatusLabels[project.status]}</span>
        </span>
      </Link>
    </li>
  );
}
