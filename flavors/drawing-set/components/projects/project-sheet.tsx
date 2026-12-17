import Link from "next/link";
import { SceneGlyph } from "@/flavors/drawing-set/components/site/scene-glyph";
import { CatalogueNumber } from "@/flavors/drawing-set/components/ui";
import { cn } from "@/flavors/drawing-set/lib/utils";

import type { Project } from "@/lib/data/types";

import { DrawingFrame } from "./drawing-frame";
import { elevationLabel } from "./elevation";
import { StatusStamp } from "./status-stamp";

export type ProjectSheetProps = {
  project: Project;
  /** Position in the full register, for the drawing number. */
  number: number;
  /** Draws the sheet-corner glyph (H3), in this glyph view slot. */
  glyph?: "a" | "b" | "c" | undefined;
  className?: string;
};

/** A featured project as a large sheet: the view, then a title strip. Tilts on fine pointers. */
export function ProjectSheet({
  project,
  number,
  glyph,
  className,
}: ProjectSheetProps) {
  return (
    <Link
      href={`/projects/${project.slug}`}
      data-tilt
      data-glyph-host
      data-cursor="Open"
      className={cn("group relative block", className)}
    >
      <div className="tilt relative border border-line bg-sheet p-3 transition-colors duration-200 fine:hover:border-line-strong">
        <span aria-hidden className="tilt-glare" />
        {glyph ? (
          <SceneGlyph
            kind="sheet"
            slot={glyph}
            className="absolute top-5 right-5 z-10 size-10"
          />
        ) : null}
        <DrawingFrame
          view="View A"
          caption={project.image ? project.image.alt : elevationLabel(project)}
          image={project.image}
          project={project}
          sizes="(min-width: 64rem) 33vw, (min-width: 40rem) 50vw, 100vw"
        />
        <div className="mt-3 grid grid-cols-[1fr_auto] items-end gap-x-4 gap-y-2 border-t border-line-strong pt-3">
          <h3 className="font-display text-h3 leading-[0.95] font-[540] uppercase [font-stretch:66%] transition-colors duration-200 fine:group-hover:text-accent">
            {project.name}
          </h3>
          <StatusStamp status={project.status} />
          <p className="col-span-2 text-sm text-ink-soft">{project.tagline}</p>
          <p className="col-span-2 flex justify-between font-mono text-mono-xs tracking-[0.08em] text-ink-faint uppercase tabular-nums">
            <CatalogueNumber n={number} className="text-ink-faint" />
            <span>{project.year ?? ""}</span>
          </p>
        </div>
      </div>
    </Link>
  );
}
