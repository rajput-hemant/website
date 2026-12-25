import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { RoomPlate } from "@/flavors/enfilade/components/plates/room-plate";
import { buttonClass } from "@/flavors/enfilade/components/primitives/button";
import { RichText } from "@/flavors/enfilade/components/primitives/rich-text";
import {
  GuideMap,
  GuideStrip,
  type GuideStop,
} from "@/flavors/enfilade/components/room/guide-map";
import { LazyGuideDriver } from "@/flavors/enfilade/components/room/lazy-guide-driver";
import { OrbitPlates } from "@/flavors/enfilade/components/room/orbit-plates";
import { Stage } from "@/flavors/enfilade/components/scene/stage";
import { Page } from "@/flavors/enfilade/components/site/page";
import { Collection } from "@/flavors/enfilade/components/works/wall-label";
import {
  catalogueNumber,
  exhibits,
  medium,
  pad2,
  roman,
  wallTextTitle,
  workEncoding,
} from "@/flavors/enfilade/lib/gallery";
import {
  encodePlan,
  guideAngles,
  planWork,
} from "@/flavors/enfilade/lib/scene/hall";
import { cn } from "@/flavors/enfilade/lib/utils";

import { orderProjectsForCatalog } from "@/lib/data/project-order";
import {
  loadProjectShowcase,
  projectMetadata,
  projectStaticParams,
} from "@/lib/data/project-page";
import { safeHref } from "@/lib/safe-href";

type Props = { params: Promise<{ slug: string }> };

export const generateStaticParams = projectStaticParams;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return projectMetadata((await params).slug);
}

const wallClass =
  "wall-stop relative flex scroll-mt-[calc(40svh+3.5rem)] flex-col justify-center outline-none max-lg:py-14 lg:min-h-[62svh] lg:scroll-mt-0 lg:py-16";

/**
 * One room, one work. The work stands on its plinth and the visitor walks
 * round it: numbered guide stops on the floor are the entry's parts (the
 * label, each part of the essay, the materials), and reaching a stop's
 * wall text moves the eye to that stop. The plan in the corner shows the
 * stops and where you stand; tap a stop, drag the room or drag across the
 * plan to walk.
 */
export default async function ProjectPage({ params }: Props) {
  const { slug } = await params;
  const result = await loadProjectShowcase(slug, orderProjectsForCatalog);
  if (!result) notFound();
  const { project, projects, index, previous: prev, next, sections } = result;
  const all = exhibits(projects);
  const exhibit = all[index];
  if (!exhibit) notFound();
  const { n, side } = exhibit;
  const works = all.map(planWork);
  const plan = encodePlan({ focus: n, works });

  const stops: GuideStop[] = [
    { id: "the-work", title: "The work" },
    ...sections.map((section, i) => ({
      id: section.id,
      title: wallTextTitle(section, i + 1),
    })),
    { id: "materials", title: "Materials" },
  ];
  const angles = guideAngles(stops.length);
  const links = [
    { label: "Visit the work", href: project.live },
    { label: "Source on GitHub", href: project.github },
  ].filter((link): link is { label: string; href: string } => !!link.href);

  return (
    <Page>
      <article aria-labelledby="entry-heading" className="relative">
        {/*
          The room, behind the wall texts on a wide screen. It is held
          inside the entry (sticky within a box the entry's size), so it
          leaves with the last stop and never stands over the doorways.
          Take hold of it and drag sideways to walk round the work.
        */}
        <div data-print="hide" className="absolute inset-0 hidden lg:block">
          <div
            id="orbit-room"
            className="sticky top-0 h-svh select-none data-orbit-dragging:cursor-grabbing data-orbit-ready:cursor-grab"
          >
            <Stage
              route="project"
              plan={plan}
              poster={
                <OrbitPlates
                  n={n}
                  side={side}
                  angles={angles}
                  works={works}
                  prefix="stage"
                  lean={0.95}
                />
              }
            />
            <div
              aria-hidden
              className="pointer-events-none absolute inset-0 bg-[linear-gradient(90deg,var(--color-ground)_0%,color-mix(in_srgb,var(--color-ground)_86%,transparent)_34%,transparent_56%)]"
            />
          </div>
        </div>
        {/*
          On a phone the room is a band at the top, a sideways drag walks
          round the work, and the stops run in a strip under it.
        */}
        <div
          data-print="hide"
          className="sticky top-0 z-[5] flex h-[calc(40svh+3.5rem)] flex-col border-b border-line bg-sunk lg:hidden"
        >
          <div
            id="orbit-band"
            aria-hidden
            className="relative min-h-0 flex-1 overflow-hidden"
          >
            <OrbitPlates
              n={n}
              side={side}
              angles={angles}
              works={works}
              prefix="band"
              lean={0}
              tight
              width={900}
              height={800}
            />
          </div>
          <nav
            aria-label="Guide stops in this room"
            className="h-14 shrink-0 border-t border-line bg-raise px-gutter py-1.5"
          >
            <GuideStrip stops={stops}>
              <LazyGuideDriver
                stops={stops}
                angles={angles}
                side={side}
                compact
                room="orbit-band"
              />
            </GuideStrip>
          </nav>
        </div>

        {/* On paper, the room as drawn from the first stop heads the entry. */}
        <figure data-print="show" aria-hidden className="print-plate hidden">
          <RoomPlate
            id="paper"
            station={{
              kind: "orbit",
              n,
              side,
              angle: angles[0] ?? 0,
              lean: 0,
            }}
            works={works}
            focus={n}
            width={1600}
            height={720}
            className="block h-auto w-full"
          />
        </figure>

        {/* Only the wall texts take the pointer; the room beside them takes a drag. */}
        <div className="relative mx-auto w-full max-w-[100rem] px-gutter max-lg:pb-16 lg:pointer-events-none">
          <div className="max-w-[36rem] lg:pointer-events-auto">
            <section
              id="the-work"
              tabIndex={-1}
              aria-labelledby="entry-heading"
              className={cn(wallClass, "lg:min-h-[calc(100svh-4rem)]")}
            >
              <p className="smallcaps">
                <Link href="/projects" className="fine:hover:text-ink">
                  Gallery I
                </Link>{" "}
                <span aria-hidden>·</span> Bay {roman(n)}{" "}
                <span aria-hidden>·</span> {catalogueNumber(n)} of{" "}
                {pad2(all.length)}
              </p>
              <h1
                id="entry-heading"
                className="mt-5 -ml-[0.03em] work-title text-display [overflow-wrap:anywhere]"
              >
                {project.name}
              </h1>
              <p className="mt-6 font-display text-statement">
                {project.tagline}
              </p>
              <dl className="mt-8 grid grid-cols-[7rem_minmax(0,1fr)] gap-x-4 gap-y-2.5 border-t border-line pt-5">
                <dt className="pt-1 smallcaps">Year</dt>
                <dd>{project.year ?? "Undated"}</dd>
                <dt className="pt-1 smallcaps">Collection</dt>
                <dd>
                  <Collection status={project.status} />
                </dd>
                <dt className="pt-1 smallcaps">Hung</dt>
                <dd>
                  Bay {roman(n)}, {side === -1 ? "left" : "right"} wall
                </dd>
                <dt className="pt-1 smallcaps">The work</dt>
                <dd className="text-sm leading-relaxed text-soft">
                  {workEncoding(exhibit, all)}
                </dd>
              </dl>
              {links.length > 0 ? (
                <div className="mt-8 flex flex-wrap gap-3">
                  {links.map((link, i) => (
                    <a
                      key={link.href}
                      href={safeHref(link.href)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={buttonClass({
                        variant: i === 0 ? "ink" : "outline",
                      })}
                    >
                      {link.label} <span aria-hidden>↗</span>
                      <span className="sr-only"> (opens in a new tab)</span>
                    </a>
                  ))}
                </div>
              ) : null}
              <p
                data-print="hide"
                className="mt-10 text-sm text-soft max-lg:hidden"
              >
                Read on, or take hold of the room and drag, to walk round the
                work: each part of the entry is a stop on the floor.
              </p>
            </section>

            {sections.map((section, i) => {
              const stop = stops[i + 1];
              return (
                <section
                  key={section.id}
                  id={section.id}
                  tabIndex={-1}
                  aria-labelledby={`${section.id}-heading`}
                  className={cn(wallClass, "print:break-inside-avoid")}
                >
                  <div>
                    <p className="flex items-center gap-3 smallcaps">
                      <span
                        aria-hidden
                        className="grid size-8 place-items-center rounded-full border border-current numeral text-[1rem] tracking-normal text-ink"
                      >
                        {i + 2}
                      </span>
                      Stop {i + 2} of {stops.length}
                    </p>
                    <h2 id={`${section.id}-heading`} className="mt-5 text-h3">
                      {stop?.title}
                    </h2>
                    <RichText
                      value={section.body}
                      className={cn(
                        "mt-5 font-display text-[clamp(1.3125rem,1.1rem+0.6vw,1.625rem)] leading-[1.4] [&_p+p]:mt-4",
                        i === 0 &&
                          // Screen only: a floated initial printed on the sheet before
                          // or after its own paragraph.
                          "first-letter:float-left first-letter:mt-1 first-letter:mr-3 first-letter:text-[3.6em] first-letter:leading-[0.8] print:first-letter:float-none print:first-letter:m-0 print:first-letter:text-[1em] print:first-letter:leading-[inherit]"
                      )}
                    />
                  </div>
                </section>
              );
            })}

            <section
              id="materials"
              tabIndex={-1}
              aria-labelledby="materials-heading"
              className={wallClass}
            >
              <div>
                <p className="flex items-center gap-3 smallcaps">
                  <span
                    aria-hidden
                    className="grid size-8 place-items-center rounded-full border border-current numeral text-[1rem] tracking-normal text-ink"
                  >
                    {stops.length}
                  </span>
                  Stop {stops.length} of {stops.length}
                </p>
                <h2 id="materials-heading" className="mt-5 text-h3">
                  Materials
                </h2>
                <p className="mt-3 text-soft">{medium(project.stack)}.</p>
                <ol className="mt-6 columns-2 gap-x-6 border-t border-line-strong pt-3">
                  {project.stack.map((item, i) => (
                    <li
                      key={item}
                      className="grid break-inside-avoid grid-cols-[1.75rem_minmax(0,1fr)] items-baseline border-b border-line py-2.5"
                    >
                      <span aria-hidden className="numeral-italic text-faint">
                        {i + 1}.
                      </span>
                      <span>{item}</span>
                    </li>
                  ))}
                </ol>
              </div>
            </section>

            {project.image ? (
              <figure className="relative m-0 pb-16">
                <Image
                  src={project.image.url}
                  alt={project.image.alt}
                  width={project.image.width}
                  height={project.image.height}
                  placeholder={project.image.blurDataUrl ? "blur" : "empty"}
                  {...(project.image.blurDataUrl !== undefined && {
                    blurDataURL: project.image.blurDataUrl,
                  })}
                  sizes="(min-width: 64rem) 34rem, 100vw"
                  className="h-auto w-full"
                />
                <figcaption className="mt-3 text-sm text-soft">
                  <cite>{project.name}</cite>, as built.
                </figcaption>
              </figure>
            ) : null}
          </div>
        </div>

        {/* The plan of this room, carried in the corner. */}
        <div
          data-print="hide"
          className="pointer-events-none sticky bottom-5 z-10 mx-auto flex w-full max-w-[100rem] justify-end px-gutter max-lg:hidden"
        >
          <nav
            aria-label="Guide stops in this room"
            className="panel pointer-events-auto w-[16rem] p-4"
          >
            <p className="flex justify-between gap-2 smallcaps">
              <span>Bay {roman(n)}</span>
              <span>Floor plan</span>
            </p>
            <GuideMap stops={stops} angles={angles} side={side}>
              <LazyGuideDriver
                stops={stops}
                angles={angles}
                side={side}
                room="orbit-room"
              />
            </GuideMap>
          </nav>
        </div>
      </article>

      <nav
        aria-label="The rooms either side"
        className="doorways relative mx-auto mt-16 grid w-full max-w-[100rem] gap-4 px-gutter pb-8 sm:grid-cols-2"
      >
        {[prev, next].map((neighbour, i) =>
          neighbour ? (
            <Link
              key={neighbour.slug}
              href={`/projects/${neighbour.slug}`}
              className={cn(
                "doorway group relative grid min-h-56 content-end gap-1 overflow-hidden border border-line-strong bg-ground p-6 pt-16 transition-colors duration-(--duration-ui) fine:hover:border-patina",
                i === 1 && "sm:text-right"
              )}
            >
              <span className="smallcaps">
                {i === 0
                  ? `← Through the doorway, ${catalogueNumber(n - 1)}`
                  : `Through the doorway, ${catalogueNumber(n + 1)} →`}
              </span>
              <span className="work-title text-[clamp(2rem,1.6rem+1.4vw,3rem)] leading-tight transition-colors duration-(--duration-ui) fine:group-hover:text-patina">
                {neighbour.name}
              </span>
              <span className="text-sm text-soft">{neighbour.tagline}</span>
            </Link>
          ) : (
            <Link
              key={i === 0 ? "door" : "end"}
              href="/projects"
              className={cn(
                "doorway group relative grid min-h-56 content-end gap-1 border border-dashed border-line-strong bg-ground p-6 pt-16 text-soft fine:hover:text-ink",
                i === 1 && "sm:text-right"
              )}
            >
              <span className="smallcaps">
                {i === 0 ? "The door you came in by" : "The end of the axis"}
              </span>
              <span className="font-display text-[clamp(2rem,1.6rem+1.4vw,3rem)] leading-tight">
                Every work, walked
              </span>
            </Link>
          )
        )}
      </nav>
    </Page>
  );
}
