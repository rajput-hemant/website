import { MissionPatch } from "@/flavors/mission/components/flight/patch";
import {
  designations,
  MAX_ORBITS,
  missionState,
  stateLabels,
} from "@/flavors/mission/lib/flight";
import {
  missionItem,
  STATE_LINE,
} from "@/flavors/mission/lib/scene/satellites";

import type { Project } from "@/lib/data/types";
import { ProjectList } from "@/components/semantic/showcase/project-list";

/**
 * The flight manifest: every mission as a ruled row in launch order, on the
 * shared projects list (its links are the page's T0, screen reader and
 * no-WebGL index). Around each link: the patch, the designation, the orbits
 * as tick marks and the payload. Each row is also a scene item, so pointing
 * at it lights its satellite on Fig. 1; the mission clock dims the rows not
 * yet launched at the scrubbed date.
 */
export function ManifestTable({
  projects,
  all,
}: {
  projects: readonly Project[];
  /** Every project, for unique designations. */
  all: readonly Project[];
}) {
  const codes = designations(all);
  return (
    <div className="manifest">
      <div aria-hidden className="manifest-head label">
        <span>Patch</span>
        <span>Mission</span>
        <span>Name and objective</span>
        <span>Launch</span>
        <span>State</span>
      </div>
      <ProjectList
        projects={projects}
        label="Mission manifest, newest launch first"
        className="manifest-rows"
        classNames={{
          item: "manifest-row",
          link: "manifest-link",
          name: "manifest-name",
          tagline: "manifest-tagline",
          year: "manifest-year",
          status: "manifest-status",
        }}
        statusLabel={(status) => stateLabels[missionState[status]]}
        renderExtra={(project, index) => {
          const state = missionState[project.status];
          const code = codes.get(project.id) ?? "";
          const orbits = Math.min(MAX_ORBITS, project.stack.length);
          return (
            <>
              <MissionPatch
                id={`row-patch-${project.slug}`}
                name={project.name}
                code={code}
                state={state}
                technologies={project.stack.length}
                year={project.year}
                index={index}
                className="manifest-patch"
              />
              <span className="manifest-code label" data-state={state}>
                {code}
              </span>
              <span className="manifest-payload">
                <span aria-hidden className="manifest-ticks">
                  {Array.from({ length: orbits }, (_, i) => (
                    <i key={i} />
                  ))}
                </span>
                <span className="sr-only">Payload: </span>
                {project.stack.join(" · ") || "Not recorded"}
              </span>
              <span aria-hidden className="manifest-pending label">
                Awaiting launch
              </span>
              {project.year !== null ? (
                <span
                  hidden
                  {...missionItem(
                    project.slug,
                    project.year,
                    STATE_LINE[state],
                    code
                  )}
                />
              ) : null}
            </>
          );
        }}
      />
    </div>
  );
}
