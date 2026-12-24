import type { Metadata } from "next";
import Link from "next/link";
import { RoomPlate } from "@/flavors/enfilade/components/plates/room-plate";
import { buttonClass } from "@/flavors/enfilade/components/primitives/button";
import { Stage } from "@/flavors/enfilade/components/scene/stage";
import { Page } from "@/flavors/enfilade/components/site/page";
import { StationPlates } from "@/flavors/enfilade/components/walk/station-plates";
import { Walkthrough } from "@/flavors/enfilade/components/walk/walkthrough";
import { Collection } from "@/flavors/enfilade/components/works/wall-label";
import {
  capital,
  catalogueNumber,
  COLLECTION_ORDER,
  collections,
  exhibits,
  formReason,
  medium,
  roman,
  spanLabel,
  spell,
  toolMarks,
  yearSpan,
} from "@/flavors/enfilade/lib/gallery";
import {
  encodePlan,
  planWork,
  type Station,
} from "@/flavors/enfilade/lib/scene/hall";

import { sitePage } from "@/content/site";
import { getProjects } from "@/lib/data";
import { orderProjectsForCatalog } from "@/lib/data/project-order";
import { pageMetadata } from "@/lib/metadata";
import { safeHref } from "@/lib/safe-href";
import { ProjectList } from "@/components/semantic/showcase/project-list";

const page = sitePage("/projects");

export function generateMetadata(): Promise<Metadata> {
  return pageMetadata(page);
}

/**
 * Gallery I, walked: the camera stands at the door looking down every
 * doorway, and each step of the scroll (or an arrow key) walks one bay
 * further along the axis, on rails, to stand before the next work with its
 * label lit. The labels are the catalogue itself, one server-rendered list
 * of links; the rooms are only the light they are read in.
 */
export default async function ProjectsPage() {
  const projects = orderProjectsForCatalog(await getProjects());
  const all = exhibits(projects);
  const works = all.map(planWork);
  const plan = encodePlan({ focus: 0, works });
  const bays = works.length;
  const span = spanLabel(yearSpan(projects));
  const stations: { key: string; station: Station }[] = [
    { key: "entrance", station: { kind: "entrance" } },
    ...all.map((exhibit) => ({
      key: String(exhibit.n),
      station: {
        kind: "work",
        n: exhibit.n,
        side: exhibit.side,
      } satisfies Station,
    })),
    { key: "exit", station: { kind: "exit", bays } },
  ];
  const labels: ReadonlyArray<readonly [string, string]> = [
    ["entrance", "The door"],
    ...all.map(
      (exhibit) =>
        [
          String(exhibit.n),
          `${catalogueNumber(exhibit.n)} ${exhibit.project.name}`,
        ] satisfies readonly [string, string]
    ),
    ["exit", "Looking back"],
  ];
  const present = COLLECTION_ORDER.filter((status) =>
    all.some((exhibit) => exhibit.project.status === status)
  );

  return (
    <Page>
      <Walkthrough labels={labels} dock="walk-dock">
        {/* The rooms: behind every label on a wide screen. */}
        <div data-print="hide" className="absolute inset-0 hidden lg:block">
          {/* Sticky inside a box the walk's size, so it leaves with the last room. */}
          <div className="sticky top-0 h-svh">
            <Stage
              route="projects"
              plan={plan}
              poster={<StationPlates stations={stations} works={works} />}
            />
            <div
              aria-hidden
              className="pointer-events-none absolute inset-0 bg-[linear-gradient(90deg,color-mix(in_srgb,var(--color-ground)_78%,transparent)_0%,color-mix(in_srgb,var(--color-ground)_40%,transparent)_30%,transparent_46%),radial-gradient(70%_80%_at_50%_45%,transparent_40%,color-mix(in_srgb,var(--color-ground)_55%,transparent))]"
            />
          </div>
        </div>
        {/* On a phone the room is a band across the top, the walk's
            controls docked in a strip under it; the labels pass under both. */}
        <div
          data-print="hide"
          className="sticky top-0 z-[5] flex h-[calc(38svh+3.5rem)] flex-col border-b border-line bg-sunk lg:hidden"
        >
          <div aria-hidden className="relative min-h-0 flex-1 overflow-hidden">
            <StationPlates
              stations={stations}
              works={works}
              prefix="band"
              tight
              width={900}
              height={720}
            />
          </div>
          <div
            id="walk-dock"
            className="h-14 shrink-0 border-t border-line bg-raise"
          />
        </div>

        {/* On paper the walk is one picture, the view down the axis. */}
        <figure
          data-print="show"
          aria-hidden
          className="print-plate mx-gutter hidden"
        >
          <RoomPlate
            id="paper"
            station={{ kind: "entrance" }}
            works={works}
            width={1600}
            height={560}
            className="block h-auto w-full"
          />
        </figure>

        <section
          id="entrance"
          data-stop="entrance"
          tabIndex={-1}
          aria-labelledby="walk-heading"
          className="relative mx-auto flex w-full max-w-[100rem] px-gutter outline-none max-lg:pt-10 max-lg:pb-24 lg:min-h-[calc(100svh-4rem)] lg:items-end lg:pb-[16svh]"
        >
          {/* The first work now stands right of the intro; a light wash of
              the room's own ground under the words is all they need. */}
          <div
            aria-hidden
            className="pointer-events-none absolute inset-y-0 left-0 hidden w-[min(40rem,42%)] bg-[radial-gradient(75%_60%_at_24%_72%,color-mix(in_srgb,var(--color-ground)_72%,transparent)_0%,color-mix(in_srgb,var(--color-ground)_38%,transparent)_55%,transparent_100%)] lg:block"
          />
          {/* The intro keeps to the room's unlit left third, clear of the
              first work. */}
          <div className="relative max-w-xl lg:max-w-[max(30vw,20rem)]">
            <p className="smallcaps">
              Gallery{" "}
              <span className="numeral-italic text-[1.0625rem] tracking-normal normal-case">
                I
              </span>{" "}
              <span aria-hidden>·</span> {span}
            </p>
            <h1
              id="walk-heading"
              className="mt-5 -ml-[0.04em] text-display [overflow-wrap:anywhere]"
            >
              Works
            </h1>
            <p className="mt-6 font-display text-statement">
              {bays === 0
                ? "The rooms are built; the works are on their way."
                : `${capital(spell(bays))} ${bays === 1 ? "room" : "rooms"} on one axis, a work in each.`}
            </p>
            <p data-print="hide" className="mt-5 text-soft">
              From the door every doorway lines up. Scroll to walk the axis one
              bay at a time, or drag the rooms sideways to walk them by hand
              <span className="max-sm:hidden">
                ; <kbd className="font-label text-ink">→</kbd> and{" "}
                <kbd className="font-label text-ink">←</kbd> step too, and{" "}
                <kbd className="font-label text-ink">Home</kbd> brings you back
                to the door
              </span>
              . Every label opens the work&rsquo;s catalogue entry.
            </p>
          </div>
        </section>

        <div className="walk-list relative mx-auto w-full max-w-[100rem] px-gutter">
          <ProjectList
            projects={projects}
            label="The works, in catalogue order"
            statusLabel={(status) => collections[status].word}
            className="grid"
            classNames={{
              // The focus ring goes round the whole label, its stack and
              // its work lines too, not only the linked title block.
              item: "bay-label panel relative flex has-[>a:focus-visible]:outline-2 has-[>a:focus-visible]:outline-offset-4 has-[>a:focus-visible]:outline-focus has-[>a:focus-visible]:outline-solid w-full scroll-mt-[calc(38svh+4.5rem)] scroll-mb-4 lg:scroll-mt-[42svh] lg:scroll-mb-[7rem] flex-col max-lg:first:mt-[6rem] p-[clamp(1.25rem,0.8rem+1.6vw,2.25rem)] max-lg:mb-[34svh] lg:my-[36svh] lg:w-[27rem] lg:odd:ml-auto",
              link: "group order-2 block focus-visible:outline-none",
              name: "block work-title text-[clamp(2.25rem,1.6rem+2.2vw,3.5rem)] leading-[0.98] transition-colors duration-(--duration-ui) fine:group-hover:text-patina",
              tagline:
                "mt-4 block border-t border-line pt-4 text-[1.0625rem] leading-relaxed",
              // On paper the cards are narrow: year and collection take a
              // line each, with no separator left hanging.
              year: "mt-4 inline-block text-sm text-soft after:content-['_·_'] print:block print:after:content-none",
              status:
                "mt-4 inline-block text-sm text-soft print:mt-0 print:block",
            }}
            renderExtra={(project, i) => {
              const exhibit = all[i];
              const n = i + 1;
              return (
                <>
                  <p className="order-1 mb-4 flex items-center justify-between gap-4 smallcaps">
                    <span>{catalogueNumber(n)}</span>
                    <span>
                      Bay {roman(n)}, {exhibit?.side === 1 ? "right" : "left"}{" "}
                      wall
                    </span>
                  </p>
                  <div className="order-3 mt-2 grid gap-1 text-sm text-soft">
                    <p>
                      <span className="sr-only">Medium: </span>
                      {medium(project.stack)}
                    </p>
                    {exhibit ? (
                      <p className="text-xs leading-relaxed print:hidden">
                        <span className="smallcaps">The work</span>{" "}
                        {formReason(exhibit)}, cast in{" "}
                        {exhibit.material === "frame"
                          ? "an open frame"
                          : exhibit.material}
                        , {toolMarks(exhibit)}
                      </p>
                    ) : null}
                    <p className="flex flex-wrap items-center gap-x-5">
                      <span
                        aria-hidden
                        className="inline-flex min-h-11 items-center gap-2 font-medium text-patina"
                      >
                        Catalogue entry →
                      </span>
                      {project.live ? (
                        <a
                          href={safeHref(project.live)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex min-h-11 items-center underline decoration-line-strong underline-offset-[0.3em] fine:hover:text-ink"
                        >
                          Visit the work<span aria-hidden> ↗</span>
                          <span className="sr-only">
                            {" "}
                            {project.name} (opens in a new tab)
                          </span>
                        </a>
                      ) : null}
                    </p>
                  </div>
                </>
              );
            }}
          />
        </div>

        <section
          id="exit"
          data-stop="exit"
          data-print="hide"
          tabIndex={-1}
          aria-labelledby="exit-heading"
          className="relative mx-auto flex w-full max-w-[100rem] px-gutter pb-28 outline-none lg:min-h-svh lg:items-center"
        >
          <div className="panel max-w-xl p-[clamp(1.25rem,0.8rem+1.6vw,2.5rem)]">
            <p className="smallcaps">The end of the axis</p>
            <h2 id="exit-heading" className="mt-4 text-h2">
              Looking back
            </h2>
            <p className="mt-4 text-soft">
              From the last room the doorways line up again, back to the door
              you came in by.
            </p>
            {present.length > 0 ? (
              <dl className="mt-6 grid gap-x-6 gap-y-3 border-t border-line pt-5 text-sm sm:grid-cols-2">
                {present.map((status) => (
                  <div key={status}>
                    <dt className="text-ink">
                      <Collection status={status} />
                    </dt>
                    <dd className="text-soft">{collections[status].meaning}</dd>
                  </div>
                ))}
              </dl>
            ) : null}
            <p className="mt-8 flex flex-wrap gap-3">
              <a href="#entrance" className={buttonClass()}>
                Back to the door <span aria-hidden>↑</span>
              </a>
              <Link
                href="/work"
                className={buttonClass({ variant: "outline" })}
              >
                Gallery II, the chronology
              </Link>
            </p>
          </div>
        </section>
      </Walkthrough>
    </Page>
  );
}
