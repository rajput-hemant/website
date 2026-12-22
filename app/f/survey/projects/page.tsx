import type { Metadata } from "next";
import { conditions } from "@/flavors/survey/components/projects/conditions";
import { SheetGround } from "@/flavors/survey/components/relief/sheet-ground";
import { SheetMap } from "@/flavors/survey/components/relief/sheet-map";
import { SheetHead } from "@/flavors/survey/components/sheet/sheet-head";
import { Page } from "@/flavors/survey/components/site/page";
import { Container } from "@/flavors/survey/components/ui/container";
import { RowFilter } from "@/flavors/survey/components/ui/row-filter";
import { sortForGazetteer } from "@/flavors/survey/lib/gazetteer-order";
import {
  cropStyle,
  cropTo,
  encodeBoard,
  poseFor,
  withProps,
} from "@/flavors/survey/lib/scene/poses";
import { getRelief } from "@/flavors/survey/lib/sheet";

import { sitePage } from "@/content/site";
import { getProjects } from "@/lib/data";
import type { ProjectStatus } from "@/lib/data/types";
import { pageMetadata } from "@/lib/metadata";
import { forwardTypes } from "@/lib/showcase/view-transition";
import { ProjectList } from "@/components/semantic/showcase/project-list";

const page = sitePage("/projects");

export function generateMetadata(): Promise<Metadata> {
  return pageMetadata(page);
}

const ORDER: ProjectStatus[] = ["active", "maintained", "wip", "archived"];

/**
 * The atlas: the whole sheet as the index. Every site is a link where it
 * lies (its year east, its own row south of the boundary), the reader pans
 * and zooms the relief and steps site to site with the arrow keys, and the
 * key of conditions filters the map and the gazetteer under it together.
 * The gazetteer is the same index as a list, in grid order.
 */
export default async function ProjectsPage() {
  const [projects, relief] = await Promise.all([getProjects(), getRelief()]);
  const sheet = withProps(relief, "projects");
  const pose = poseFor(relief, "projects");
  // A phone shows a square of the sheet, centred on the sites (the median
  // site's easting); the reader pans east to the hills.
  const eastings = relief.sites.map((s) => s.x).sort((a, b) => a - b);
  const narrow = cropTo(
    pose.window,
    1,
    eastings[Math.floor(eastings.length / 2)] ?? pose.window.cx
  );
  const refOf = new Map(relief.sites.map((s) => [s.slug, s.ref]));
  const rows = sortForGazetteer(projects, relief.sites);
  const options = ORDER.map((status) => ({
    slug: status,
    label: conditions[status].label,
    count: projects.filter((p) => p.status === status).length,
  })).filter((o) => o.count > 0);
  const years = new Set(
    projects.flatMap((p) => (p.year != null ? [p.year] : []))
  );

  return (
    <Page>
      <SheetHead
        current="/projects"
        place="Gazetteer"
        title={page.title}
        lede="Every project is a surveyed site on the sheet, in the column of the year it began, south of the boundary with employment. Pan and zoom the relief, or read the gazetteer under it."
        facts={[
          { label: "Sites", value: projects.length },
          { label: "Grid columns", value: years.size },
          {
            label: "In use or maintained",
            value: projects.filter(
              (p) => p.status === "active" || p.status === "maintained"
            ).length,
          },
        ]}
      />

      <Container className="mt-8">
        <div id="gazetteer" data-atlas>
          <section aria-labelledby="atlas-heading">
            <h2 id="atlas-heading" className="sr-only">
              The sites on the sheet
            </h2>
            <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-4 border-b border-rule pb-4">
              <RowFilter
                boardId="gazetteer"
                filterKey="status"
                label="Key: show sites by condition"
                allLabel="All sites"
                options={options}
              />
              <div data-instrument="atlas" className="min-h-11" />
            </div>
            <div className="mt-5 border border-rule-strong">
              <SheetMap
                relief={sheet}
                board={encodeBoard(sheet, pose, narrow)}
                crop={cropStyle(pose.window, narrow)}
                focus={pose.focus}
                route="projects"
              >
                <SheetGround relief={sheet} id="atlas" />
              </SheetMap>
            </div>
            <div className="mt-4 flex flex-wrap items-start justify-between gap-x-10 gap-y-4">
              <p className="caps max-w-[60ch] text-ink-faint">
                Drag to pan · pinch or Ctrl and wheel to zoom · arrow keys step
                site to site
              </p>
              <div data-instrument="relief" hidden />
            </div>
          </section>

          <section aria-labelledby="list-heading" className="mt-section">
            <div className="flex flex-wrap items-baseline justify-between gap-4 border-b-[1.5px] border-rule-strong pb-3">
              <h2 id="list-heading" className="spaced text-h3 tracking-[0.2em]">
                Gazetteer
              </h2>
              <p className="caps text-ink-faint">
                In grid order: easting, then northing
              </p>
            </div>
            <p aria-live="polite" className="sr-only">
              <span data-board-count>{projects.length}</span> sites shown
            </p>
            <ProjectList
              projects={rows}
              label="Surveyed sites"
              transitionTypes={forwardTypes()}
              statusLabel={(status) => conditions[status].label}
              className="grid"
              classNames={{
                item: "group grid grid-cols-[5.5rem_minmax(0,1fr)] items-baseline gap-x-5 border-b border-rule py-4 transition-colors duration-150 sm:grid-cols-[7rem_minmax(0,1fr)] fine:hover:bg-highlight",
                link: "grid grid-cols-[minmax(0,1fr)_auto] items-baseline gap-x-6 gap-y-1 outline-offset-4 sm:grid-cols-[minmax(0,1fr)_4rem_8rem]",
                name: "font-display text-lead leading-tight underline decoration-transparent underline-offset-[0.2em] transition-[text-decoration-color] fine:group-hover:decoration-contour",
                tagline:
                  "col-start-1 row-start-2 font-serif text-[0.9375rem] text-ink-soft italic",
                year: "caps text-ink-faint tabular-nums max-sm:hidden",
                status: "caps text-right text-ink-soft",
              }}
              renderExtra={(project) => (
                <span
                  aria-hidden
                  className="order-first font-sans text-[1.0625rem] font-semibold tracking-[0.06em] text-water tabular-nums"
                >
                  {refOf.get(project.slug) ?? "unset"}
                </span>
              )}
            />
          </section>
        </div>
      </Container>
    </Page>
  );
}
