import { dwgLabel } from "@/flavors/drawing-set/components/projects/sheet";

import type { Project, SkillGroup } from "@/lib/data/types";

import { skillUse } from "./skills-matrix";

/** A, B, C... the item mark for a row within its group's schedule. */
const mark = (index: number) => String.fromCharCode(65 + (index % 26));

/**
 * Skills as a finish schedule: one table per group, an item mark and the
 * skill, then a column per drawing (the projects, in register order) with a
 * tick where that drawing's stack uses the item, and the count, the way a
 * set cross-references each finish to the sheets it appears on. The ticks
 * come only from the projects' own stacks; an item no drawing uses is
 * scheduled with an empty row, which is a fact too.
 */
export function SkillsSchedule({
  groups,
  projects,
}: {
  groups: SkillGroup[];
  projects: Pick<Project, "slug" | "name" | "stack">[];
}) {
  return (
    <div data-scene-section className="gap-x-12 lg:columns-2">
      {groups.map((group) => {
        const use = skillUse(group.items, projects);
        return (
          <div
            key={group.id}
            id={`skills-${group.id}`}
            data-scene-item={`schedule:${group.id}`}
            data-scene-href={`#skills-${group.id}`}
            data-scene-label={group.title}
            className="mb-10 break-inside-avoid"
          >
            {/* Focusable, so the schedule scrolls by keyboard where it is wider than a phone. */}
            <div
              role="region"
              aria-label={`${group.title} schedule`}
              tabIndex={0}
              className="relative overflow-x-auto focus-visible:outline-2 focus-visible:outline-accent max-sm:mask-r-from-[calc(100%-2.5rem)] max-sm:mask-r-to-100%"
            >
              <table className="finish-schedule">
                <caption>
                  <span className="flex justify-between">
                    <span className="text-ink">{group.title}</span>
                    <span>{group.items.length} items</span>
                  </span>
                </caption>
                <thead>
                  <tr>
                    <th scope="col">Mark</th>
                    <th scope="col">{group.title}</th>
                    {projects.map((project, i) => (
                      <th key={project.slug} scope="col" className="dwg">
                        <span aria-hidden>
                          {String(i + 1).padStart(2, "0")}
                        </span>
                        <span className="sr-only">
                          {dwgLabel(i + 1)}, {project.name}
                        </span>
                      </th>
                    ))}
                    <th scope="col" className="count">
                      Used
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {group.items.map((item, index) => {
                    const ticks = use.get(item) ?? [];
                    const count = ticks.filter(Boolean).length;
                    return (
                      <tr key={item} data-used={count > 0 || undefined}>
                        <td className="mark">{mark(index)}</td>
                        <th scope="row">{item}</th>
                        {ticks.map((on, i) => (
                          <td key={projects[i]?.slug ?? i} className="dwg">
                            {on ? (
                              <span className="tick">
                                <span className="sr-only">used</span>
                              </span>
                            ) : null}
                          </td>
                        ))}
                        <td className="count">{count > 0 ? count : "-"}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        );
      })}
    </div>
  );
}
