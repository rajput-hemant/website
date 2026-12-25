import { pad2, Seg } from "@/flavors/surface/components/ui/seg";
import { cn, cssVars } from "@/flavors/surface/lib/utils";

import type { Project } from "@/lib/data/types";
import { forwardTypes, transitionName } from "@/lib/showcase/view-transition";
import {
  projectItemId,
  ProjectList,
} from "@/components/semantic/showcase/project-list";
import { SharedTransition } from "@/components/semantic/showcase/view-transition";

import { lamp } from "./status";

/** Segments on a strip's meter: one per tool in the project's stack. */
export const METER = 6;

/** The years the strips' faders span: the earliest project to the latest. */
export function yearSpan(projects: readonly Project[]) {
  const years = projects.flatMap((p) => (p.year != null ? [p.year] : []));
  const now = new Date().getFullYear();
  const from = years.length > 0 ? Math.min(...years) : now;
  const to = years.length > 0 ? Math.max(...years) : now;
  return { from, to: to > from ? to : from + 1 };
}

/** Where a year sits on a fader, 0 (bottom) to 1 (top). */
export const faderAt = (
  year: number | null | undefined,
  span: { from: number; to: number }
) => (year == null ? 0 : (year - span.from) / (span.to - span.from));

/**
 * Every project as a channel strip on one console, side by side: the
 * channel number and status lamp, a meter that reads the stack's depth, a
 * fader set at the project's year and the Mute and Solo keys, over the
 * scribble strip with its name. The strip is the shared `ProjectList` (one
 * ordered list of links, the first paint and the screen reader page); its
 * link is the scribble strip and covers the whole strip, so Solo, a click
 * anywhere on it, opens the project.
 */
export function Console({
  projects,
  className,
}: {
  projects: readonly Project[];
  className?: string;
}) {
  const span = yearSpan(projects);

  return (
    <div className={cn("console", className)}>
      <ProjectList
        projects={projects}
        label="Presets"
        className="console-row"
        classNames={{
          item: "strip",
          link: "scribble",
          name: "scribble-name",
          tagline: "sr-only",
          year: "scribble-year",
          status: "sr-only",
        }}
        transitionTypes={forwardTypes()}
        renderExtra={(project, i) => (
          <SharedTransition
            name={transitionName("preset", project.slug)}
            share="preset-morph"
          >
            <StripGear project={project} index={i} span={span} />
          </SharedTransition>
        )}
      />
    </div>
  );
}

export { projectItemId };

/**
 * A strip's hardware, drawn from the project: the channel number and status
 * lamp, the meter (stack depth), the fader at the project's year with the
 * console's year scale, and the Mute and Solo keys. Decorative: the strip's
 * facts are in its link text. `solo` lights the Solo key, for the detail page.
 */
export function StripGear({
  project,
  index,
  span,
  solo = false,
  className,
}: {
  project: Project;
  index: number;
  span: { from: number; to: number };
  solo?: boolean;
  className?: string;
}) {
  const i = index;
  const state = lamp[project.status];
  const depth = Math.min(project.stack.length, METER);
  const years = Array.from(
    { length: span.to - span.from + 1 },
    (_, n) => span.from + n
  );
  return (
    <div
      aria-hidden
      className={cn("strip-gear", solo && "strip-solo", className)}
      style={cssVars({
        "--fader": String(faderAt(project.year, span)),
      })}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="glass px-1.5 py-1">
          <Seg value={pad2(i + 1)} className="h-5" />
        </span>
        <span
          data-lamp-slot
          data-tone={state.on ? "signal" : "off"}
          className="relative inline-flex size-3.5 items-center justify-center"
        >
          <span data-bench-poster className="contents">
            <span
              data-on={state.on ? "" : undefined}
              data-pulse={state.pulse ? "" : undefined}
              className="led"
            />
          </span>
          <span
            data-bench-host
            className="pointer-events-none absolute inset-0"
          />
          <span
            data-pulse={state.pulse ? "" : undefined}
            className="jewel-halo"
          />
        </span>
      </div>

      <div className="strip-body">
        <ol className="strip-meter">
          {Array.from({ length: METER }, (_, s) => (
            <li
              key={s}
              data-lit={s < depth ? "" : undefined}
              data-peak={s === METER - 1 ? "" : undefined}
              style={cssVars({ "--s": String(s) })}
            />
          ))}
        </ol>
        <div className="strip-fader">
          <span className="strip-slot" />
          <span className="strip-scale">
            {years.map((year) => (
              <span
                key={year}
                data-year={`'${String(year).slice(-2)}`}
                style={cssVars({
                  "--at": String(faderAt(year, span)),
                })}
              />
            ))}
          </span>
          <span className="strip-cap" />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-1.5">
        <span className="strip-key" data-mute>
          <span className="led" />M
        </span>
        <span className="strip-key" data-solo>
          <span className="led" data-on={solo ? "" : undefined} />S
        </span>
      </div>
    </div>
  );
}
