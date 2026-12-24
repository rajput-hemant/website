import { ScenePoster } from "@/flavors/broadside/components/site/scene-poster";
import { SceneSlot } from "@/flavors/broadside/components/site/scene-slot";
import { caseCss, type Sort } from "@/flavors/broadside/lib/case";
import { COVER, plateOf, type Plate } from "@/flavors/broadside/lib/plates";
import { fitChars, pad2 } from "@/flavors/broadside/lib/utils";

import type { Project } from "@/lib/data/types";
import { ProjectList } from "@/components/semantic/showcase/project-list";

import { TypeCase } from "./type-case";

/** Slugs safe to name in a CSS selector without escaping. */
const SAFE_SLUG = /^[a-z0-9-]{1,120}$/i;

/**
 * Each line's letter count (`--chars`), as one stylesheet, since the shared
 * list owns its items' markup. A line is sized from its count, so every
 * name fills the sheet at its own size, the way a poster printer chose a
 * fount per line.
 */
function fitSheet(projects: readonly Project[]) {
  return projects
    .filter((project) => SAFE_SLUG.test(project.slug))
    .map(
      (project) =>
        `.type-list>[data-slug="${project.slug}"]{--chars:${fitChars(project.name.replace(/\s+/g, "x"), 6)}}`
    )
    .join("");
}

/** A short, stable name for a string (djb2), for the style's href. */
function hash(text: string): string {
  let h = 5381;
  for (let i = 0; i < text.length; i++)
    h = ((h << 5) + h + text.charCodeAt(i)) | 0;
  return (h >>> 0).toString(36);
}

/**
 * The projects index as a sheet of type: every name set as large as its line
 * allows, one per line, numbered in the margin. It is the shared
 * `ProjectList`, so it is the first paint, the screen reader page and the
 * no-WebGL page. A fine pointer widens the line it is over and squeezes the
 * rest (styles.css, `.type-list`); the plate docked in the right column
 * leaves its dock and travels beside the pointer, printing that project
 * (plate-follower.tsx, after idle). On touch each line carries its own
 * plate, and before the scene is in, the hovered line shows its plate.
 * Given `sorts`, the case above the sheet resets it to one sort's lines
 * (type-case.tsx, CSS from the checked radio).
 */
export function TypeIndex({
  projects,
  plates,
  catalogue = projects,
  label = "Projects",
  hint = "Point at a line to print its plate",
  sorts = [],
}: {
  projects: readonly Project[];
  plates: readonly Plate[];
  /** The full catalogue the numbers count in, when `projects` is a selection of it. */
  catalogue?: readonly Project[];
  label?: string;
  hint?: string;
  /** The case's sorts (lib/case.ts); none, and the sheet has no case. */
  sorts?: readonly Sort[];
}) {
  const css = fitSheet(projects) + caseCss(sorts);
  return (
    <div className="type-sheet">
      {/* React dedupes hoisted styles by href, so the href names this exact sheet. */}
      <style href={`bs-type-${hash(css)}`} precedence="default">
        {css}
      </style>
      <TypeCase sorts={sorts} total={projects.length} />
      <ProjectList
        projects={projects}
        label={label}
        className="type-list"
        classNames={{
          item: "type-line",
          link: "type-link",
          name: "type-name",
          tagline: "type-tagline",
          year: "type-year",
          status: "type-status",
        }}
        renderExtra={(project) => {
          const index = Math.max(0, catalogue.indexOf(project));
          return (
            <>
              <span aria-hidden className="type-n">
                {pad2(index + 1)}
              </span>
              <span aria-hidden className="line-plate">
                <ScenePoster plate={plateOf(project, index)} route="projects" />
              </span>
            </>
          );
        }}
      />
      <div className="type-dock" aria-hidden>
        <div className="type-dock-inner">
          <div data-plate-follower className="plate-follower">
            <SceneSlot
              route="projects"
              lit={COVER}
              plates={plates}
              holder="index"
              className="size-full"
            />
          </div>
          <p className="mt-4 meta max-lg:hidden">{hint}</p>
        </div>
      </div>
    </div>
  );
}
