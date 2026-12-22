import { Overprint } from "@/flavors/press/components/print/overprint";
import { impose, imposeCss, pageCount } from "@/flavors/press/lib/imposition";
import { printStatus } from "@/flavors/press/lib/proof";

import type { Project, ProjectStatus } from "@/lib/data/types";
import { pad2 } from "@/lib/pad2";
import { transitionName } from "@/lib/showcase/view-transition";
import { ProjectList } from "@/components/semantic/showcase/project-list";
import { SharedTransition } from "@/components/semantic/showcase/view-transition";

import { ImpositionControls } from "./imposition-controls";
import { StatusStamp } from "./status-stamp";

const ID = "imposed";
const ORDER: ProjectStatus[] = ["active", "maintained", "wip", "archived"];

/** The page art behind a signature's link: its number, its initial in two plates, its stamp. */
function PageArt({ project, sig }: { project: Project; sig: number }) {
  const initial = project.name.charAt(0).toUpperCase();
  return (
    <div aria-hidden className="imposed-art">
      {/* Folio and stamp share a row and wrap: on a narrow page the stamp drops under the folio. */}
      <span className="imposed-head">
        <span className="slug">
          {pad2(sig)}
          {project.year != null ? <> &nbsp;/&nbsp; {project.year}</> : null}
        </span>
        <StatusStamp status={project.status} className="imposed-stamp" />
      </span>
      <SharedTransition
        name={transitionName("sig", project.slug)}
        share="sig-morph"
      >
        <span className="imposed-initial">
          <Overprint>{initial}</Overprint>
        </span>
      </SharedTransition>
      <span className="imposed-rules" />
    </div>
  );
}

/**
 * The projects index as an imposed press sheet: every signature a page on
 * one sheet, in printer's spreads, every other row printed upside down,
 * with fold and trim marks and the control strip along the gripper edge.
 * The pages are the shared `ProjectList` (the first paint, the screen reader
 * list and the no-script page); this sheet only places them. Pointing at a
 * turned page turns it the right way up and registers it; Fold folds the
 * sheet into the signature, pages in reading order. Masking by stamp is
 * a radio group, applied by CSS alone.
 */
export function ImposedSheet({ projects }: { projects: Project[] }) {
  const pages = pageCount(projects.length);
  const css = [
    imposeCss(impose(pages, 2), `#${ID}`, "m"),
    imposeCss(impose(pages, 4), `#${ID}`, "d"),
    projects
      .map(
        (p, i) =>
          `[data-vt-fold] #${ID} > li:nth-child(${i + 1}) { view-transition-name: ${transitionName("page", p.slug)}; }`
      )
      .join("\n"),
  ].join("\n");
  const statuses = ORDER.filter((s) => projects.some((p) => p.status === s));

  return (
    <div data-imposition className="imposition">
      <style href="press-imposition" precedence="default">
        {css}
      </style>
      <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-4">
        <fieldset className="imposition-mask flex flex-wrap items-center gap-x-1 gap-y-2">
          <legend className="mb-2 slug">Mask the plate by stamp</legend>
          {[
            { value: "all", label: "Every stamp" },
            ...statuses.map((status) => ({
              value: status,
              label: printStatus[status].label,
            })),
          ].map((chip) => (
            <label key={chip.value} className="imposition-chip">
              <input
                type="radio"
                name="stamp"
                value={chip.value}
                defaultChecked={chip.value === "all"}
                className="sr-only"
              />
              {chip.label}
            </label>
          ))}
        </fieldset>
        <ImpositionControls target={ID} />
      </div>

      <div className="imposition-sheet crop-marks mt-6">
        <p aria-hidden className="imposition-slug slug">
          <span className="imposed-only">
            Sheet 2 of 8 &nbsp;/&nbsp; {pages}-page signature, imposed
            &nbsp;/&nbsp; head to head
          </span>
          <span className="folded-only">
            Signature 1 &nbsp;/&nbsp; folded, read in order
          </span>
        </p>
        <div className="imposition-grid">
          <div id={`${ID}-pages`} aria-hidden className="imposition-pages">
            {Array.from({ length: pages }, (_, i) => (
              <div
                key={i}
                data-page={i + 1}
                data-blank={i >= projects.length ? "" : undefined}
                className="imposition-page"
              >
                <span className="imposition-folio slug">{i + 1}</span>
                {i >= projects.length ? (
                  <span className="slug">Blank</span>
                ) : null}
              </div>
            ))}
          </div>
          <ProjectList
            id={ID}
            projects={projects}
            label="Signatures"
            className="imposition-list"
            classNames={{
              item: "imposed registers",
              link: "imposed-link",
              name: "imposed-name",
              tagline: "imposed-tagline",
              year: "sr-only",
              status: "sr-only",
            }}
            statusLabel={(status) => printStatus[status].label}
            renderExtra={(project, i) => (
              <PageArt project={project} sig={i + 1} />
            )}
          />
        </div>
        <div aria-hidden className="imposition-strip">
          {projects.map((project) => (
            <i
              key={project.slug}
              className={project.featured ? "overprint" : "imposition-tint"}
            />
          ))}
          <span className="slug">
            Control strip &nbsp;/&nbsp; solid = featured
          </span>
        </div>
      </div>
    </div>
  );
}
