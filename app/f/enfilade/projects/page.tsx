import type { Metadata } from "next";
import Link from "next/link";
import { RoomPlate } from "@/flavors/enfilade/components/plates/room-plate";
import { Container } from "@/flavors/enfilade/components/primitives/container";
import { PageHeader } from "@/flavors/enfilade/components/primitives/page-header";
import { Stage } from "@/flavors/enfilade/components/scene/stage";
import { Page } from "@/flavors/enfilade/components/site/page";
import { Collection } from "@/flavors/enfilade/components/works/wall-label";
import {
  catalogueNumber,
  COLLECTION_ORDER,
  collections,
  exhibits,
  medium,
  spanLabel,
  yearSpan,
} from "@/flavors/enfilade/lib/gallery";
import {
  encodePlan,
  workItem,
  type Station,
} from "@/flavors/enfilade/lib/scene/hall";

import { sitePage } from "@/content/site";
import { getProjects } from "@/lib/data";
import { orderProjectsForCatalog } from "@/lib/data/project-order";
import { pageMetadata } from "@/lib/metadata";

const page = sitePage("/projects");

export function generateMetadata(): Promise<Metadata> {
  return pageMetadata(page);
}

/**
 * The catalogue of works: the whole hang seen from above with the ceiling
 * lifted, then every work as a catalogue line. Pointing at a line lights its
 * work in the plan.
 */
export default async function ProjectsPage() {
  const projects = await getProjects();
  const all = exhibits(orderProjectsForCatalog(projects));
  const works = all.map(({ form, material, height }) => ({
    form,
    material,
    height,
  }));
  const plan = encodePlan({ focus: 0, works });
  const station: Station = { kind: "plan", bays: works.length };
  const present = COLLECTION_ORDER.filter((status) =>
    all.some((exhibit) => exhibit.project.status === status)
  );

  return (
    <Page>
      <PageHeader
        gallery="I"
        room="Catalogue of works"
        title="Works"
        lede={page.description}
        meta={[
          { label: "Works", value: String(all.length) },
          { label: "Dates", value: spanLabel(yearSpan(projects)) },
          {
            label: "On view or kept",
            value: String(
              all.filter((exhibit) => exhibit.project.status !== "archived")
                .length
            ),
          },
        ]}
      />

      <Container className="mt-14">
        <figure className="m-0">
          <div className="relative aspect-[4/3] overflow-hidden max-lg:bg-sunk sm:aspect-[21/9]">
            <div className="absolute inset-0 lg:hidden">
              <RoomPlate
                id="plan-mobile"
                station={station}
                works={works}
                width={1200}
                height={900}
                className="size-full"
              />
            </div>
            <div data-print="hide" className="absolute inset-0 max-lg:hidden">
              <Stage
                route="projects"
                plan={plan}
                poster={
                  <RoomPlate
                    id="plan-stage"
                    station={station}
                    works={works}
                    width={2100}
                    height={900}
                    className="size-full"
                  />
                }
              />
            </div>
          </div>
          <figcaption className="mt-3 flex flex-wrap justify-between gap-x-6 gap-y-1 text-sm text-soft">
            <span>
              The hang, ceiling lifted: {all.length} bays, one work in each, in
              catalogue order from the door.
            </span>
            <span className="smallcaps">Plan, not to scale</span>
          </figcaption>
        </figure>
      </Container>

      <Container
        as="section"
        aria-labelledby="catalogue-heading"
        className="mt-section"
      >
        <div className="grid items-end gap-6 border-b border-line-strong pb-5 md:grid-cols-[minmax(0,1fr)_auto]">
          <h2 id="catalogue-heading" className="text-h2">
            The catalogue
          </h2>
          <ul
            aria-label="Collections"
            className="flex flex-wrap gap-x-6 gap-y-2 text-sm text-soft"
          >
            {present.map((status) => (
              <li key={status}>
                <Collection status={status} />
                <span className="sr-only">: {collections[status].meaning}</span>
              </li>
            ))}
          </ul>
        </div>
        <ol>
          {all.map((exhibit) => (
            <li key={exhibit.project.id}>
              <Link
                href={`/projects/${exhibit.project.slug}`}
                data-scene-item={workItem(exhibit.n)}
                className="group grid grid-cols-[3.25rem_minmax(0,1fr)] gap-x-4 gap-y-1 border-b border-line py-6 md:grid-cols-[4.5rem_minmax(0,1.1fr)_minmax(0,1fr)_11rem] md:items-baseline"
              >
                <span className="numeral text-[1.375rem] text-faint transition-colors duration-(--duration-ui) group-data-scene-active:text-patina fine:group-hover:text-patina">
                  <span className="sr-only">{catalogueNumber(exhibit.n)}</span>
                  <span aria-hidden>{String(exhibit.n).padStart(2, "0")}</span>
                </span>
                <span className="min-w-0">
                  <span className="block work-title text-[clamp(1.75rem,1.4rem+1.2vw,2.5rem)] leading-[1.02] transition-colors duration-(--duration-ui) fine:group-hover:text-patina">
                    {exhibit.project.name}
                  </span>
                  <span className="mt-1.5 block text-soft">
                    {exhibit.project.tagline}
                  </span>
                </span>
                <span className="col-start-2 text-sm text-soft md:col-start-auto">
                  {exhibit.project.year ?? "Undated"}
                  <span aria-hidden> · </span>
                  <span className="sr-only">. Medium: </span>
                  {medium(exhibit.project.stack)}
                </span>
                <span className="col-start-2 text-sm md:col-start-auto md:text-right">
                  <Collection status={exhibit.project.status} />
                </span>
              </Link>
            </li>
          ))}
        </ol>
      </Container>
    </Page>
  );
}
