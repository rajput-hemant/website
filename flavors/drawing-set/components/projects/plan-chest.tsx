import Link from "next/link";
import { cn, cssVars } from "@/flavors/drawing-set/lib/utils";

import type { Project, ProjectStatus } from "@/lib/data/types";
import { forwardTypes, transitionName } from "@/lib/showcase/view-transition";
import { SharedTransition } from "@/components/semantic/showcase/view-transition";

import { DrawerPull } from "./drawer-pull";
import { Elevation, elevationLabel } from "./elevation";
import { drawingNumber, dwgLabel } from "./sheet";
import { StatusStamp } from "./status-stamp";

/** Drawer order, top to bottom: work in hand first, superseded sheets at the bottom. */
const DRAWERS: { status: ProjectStatus; letter: string; label: string }[] = [
  { status: "wip", letter: "A", label: "In progress" },
  { status: "active", letter: "B", label: "Issued" },
  { status: "maintained", letter: "C", label: "As built" },
  { status: "archived", letter: "D", label: "Superseded" },
];

export type ChestDrawer = {
  status: ProjectStatus;
  letter: string;
  label: string;
  projects: Project[];
};

/** The register's projects filed by status, one drawer each; empty drawers are left out. */
export function fileDrawers(projects: readonly Project[]): ChestDrawer[] {
  return DRAWERS.map((drawer) => ({
    ...drawer,
    projects: projects.filter((project) => project.status === drawer.status),
  })).filter((drawer) => drawer.projects.length > 0);
}

/** The fullest drawer is the one left pulled out when the page opens. */
export function openDrawerIndex(drawers: readonly ChestDrawer[]): number {
  let best = 0;
  drawers.forEach((drawer, i) => {
    if (drawer.projects.length > (drawers[best]?.projects.length ?? 0))
      best = i;
  });
  return best;
}

const pad3 = (n: number) => String(n).padStart(3, "0");

function ChestSheet({
  project,
  number,
  index,
}: {
  project: Project;
  number: number;
  index: number;
}) {
  return (
    <li className="chest-sheet-slot" style={cssVars({ "--i": String(index) })}>
      <Link
        href={`/projects/${project.slug}`}
        transitionTypes={forwardTypes()}
        data-cursor="Pull"
        data-scene-item={`project:${project.slug}`}
        data-sheet={project.slug}
        className="chest-sheet group"
      >
        <span className="chest-sheet-paper">
          <SharedTransition
            name={transitionName("sheet", project.slug)}
            share="sheet-morph"
          >
            <span className="elevation-box relative block aspect-[16/10] border border-line bg-sheet-deep">
              <Elevation project={project} className="absolute inset-0 p-2" />
              <span
                aria-hidden
                className="absolute top-1.5 left-2 font-mono text-[0.5625rem] tracking-[0.08em] text-ink-faint uppercase"
              >
                View A · {elevationLabel(project)}
              </span>
            </span>
          </SharedTransition>
          {/* The sheet's title block, bottom right as on any drawing. */}
          <span className="mt-2 grid grid-cols-[minmax(0,1fr)_auto] border border-line-strong">
            <span className="border-r border-line-strong px-2.5 py-2">
              <span className="block font-display text-[1.375rem] leading-[0.95] font-[540] text-ink uppercase [font-stretch:66%] transition-colors duration-(--duration-ui) group-focus-visible:text-accent fine:group-hover:text-accent">
                {project.name}
              </span>
              <span className="mt-1.5 line-clamp-2 block text-[0.8125rem] leading-snug text-ink-soft">
                {project.tagline}
              </span>
            </span>
            <span className="grid w-[4.75rem] grid-rows-2 font-mono text-[0.625rem] tracking-[0.08em] text-ink-faint uppercase">
              <span className="border-b border-line-strong px-2 py-1.5">
                DWG
                <span className="block text-mono-sm text-ink tabular-nums">
                  {pad3(number)}
                </span>
              </span>
              <span className="px-2 py-1.5">
                Year
                <span className="block text-mono-sm text-ink tabular-nums">
                  {project.year ?? "--"}
                </span>
              </span>
            </span>
          </span>
          <span className="mt-2 flex items-center justify-between gap-3">
            <StatusStamp status={project.status} />
            {project.featured ? (
              <span className="font-mono text-[0.625rem] tracking-[0.12em] text-accent uppercase">
                Selected
              </span>
            ) : null}
          </span>
        </span>
      </Link>
    </li>
  );
}

/**
 * The projects index as the front of a flat-file plan chest (SHOWCASE 6.1):
 * one drawer per status, each a native `<details>` so it works at T0, with a
 * label card listing the drawing numbers inside. Pulling a drawer (click,
 * Enter, or dragging its handle, DrawerPull) slides it out in perspective and
 * fans its sheets; each sheet is a project, with its generated elevation and
 * title block, and a link to the drawing. The drawing list beside it is the
 * complete list in register order.
 */
export function PlanChest({
  projects,
  className,
}: {
  projects: readonly Project[];
  className?: string;
}) {
  const drawers = fileDrawers(projects);
  const open = openDrawerIndex(drawers);
  return (
    <section aria-labelledby="chest-heading" className={cn("chest", className)}>
      <h2 id="chest-heading" className="sr-only">
        Plan chest: drawings filed by status
      </h2>
      <div className="chest-carcass">
        <span aria-hidden className="chest-top" />
        <span aria-hidden className="chest-side" />
        <ol className="chest-drawers">
          {drawers.map((drawer, d) => (
            <li key={drawer.status}>
              <details
                className="chest-drawer"
                name="plan-chest"
                open={d === open}
                data-drawer={drawer.status}
              >
                <summary className="chest-front">
                  <span aria-hidden className="chest-letter">
                    {drawer.letter}
                  </span>
                  <span className="chest-label">
                    <span className="chest-label-title">{drawer.label}</span>
                    <span className="chest-label-meta">
                      {drawer.projects.length}{" "}
                      {drawer.projects.length === 1 ? "sheet" : "sheets"}
                      <span aria-hidden className="mx-1.5">
                        ·
                      </span>
                      DWG{" "}
                      {drawer.projects
                        .map((project) =>
                          pad3(drawingNumber(projects, project.slug))
                        )
                        .join(", ")}
                    </span>
                  </span>
                  <DrawerPull />
                </summary>
                <div className="chest-tray">
                  <span aria-hidden className="chest-tray-floor" />
                  <ol
                    className="chest-fan"
                    aria-label={`${drawer.label}: ${drawer.projects.length} ${drawer.projects.length === 1 ? "drawing" : "drawings"}`}
                  >
                    {drawer.projects.map((project, i) => (
                      <ChestSheet
                        key={project.id}
                        project={project}
                        number={drawingNumber(projects, project.slug)}
                        index={i}
                      />
                    ))}
                  </ol>
                </div>
              </details>
            </li>
          ))}
        </ol>
      </div>
      <p className="mt-3 font-mono text-mono-xs tracking-[0.08em] text-ink-faint uppercase">
        <span className="text-accent">Note 2</span> Pull a drawer by its handle,
        or press its label. {dwgLabel(1)} to {dwgLabel(projects.length)} are all
        in the drawing list too.
      </p>
    </section>
  );
}
