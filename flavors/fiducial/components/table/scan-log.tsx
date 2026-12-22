import { EventGlyph } from "@/flavors/fiducial/components/chamber/event-glyph";
import {
  STATUS_NAME,
  topology,
  type ChamberEvent,
} from "@/flavors/fiducial/lib/chamber/events";
import { figureOf } from "@/flavors/fiducial/lib/chamber/model";
import { cn } from "@/flavors/fiducial/lib/utils";

import type { Project } from "@/lib/data/types";
import { forwardTypes } from "@/lib/showcase/view-transition";
import { ProjectList } from "@/components/semantic/showcase/project-list";

/**
 * The scanning log: the shared list of projects, one typed line per event
 * with its figure and a sketch of the event alone. It is the index's first
 * paint and its keyboard and screen-reader path; on the table, pointing at
 * a line rings its event and focusing one flies the stage there.
 */
export function ScanLog({
  projects,
  events,
  className,
}: {
  projects: readonly Project[];
  events: readonly ChamberEvent[];
  className?: string;
}) {
  return (
    <ProjectList
      projects={projects}
      label="Scanning log"
      transitionTypes={forwardTypes()}
      statusLabel={(status) => STATUS_NAME[status] ?? status}
      className={cn("fd-log-list", className)}
      classNames={{
        item: "fd-log-row",
        link: "fd-log-link",
        name: "fd-log-name",
        tagline: "fd-log-tagline",
        year: "fd-log-year",
        status: "fd-log-status",
      }}
      renderExtra={(_, i) => {
        const event = events[i];
        if (!event) return null;
        return (
          <>
            <span aria-hidden className="fd-log-figure">
              {figureOf(i)}
            </span>
            <EventGlyph event={event} className="fd-log-glyph" />
            <span aria-hidden className="fd-log-topology">
              {topology(event)}
            </span>
          </>
        );
      }}
    />
  );
}
