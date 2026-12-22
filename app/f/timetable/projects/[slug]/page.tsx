import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CallingPattern } from "@/flavors/timetable/components/projects/calling-pattern";
import { StripMap } from "@/flavors/timetable/components/projects/strip-map";
import { Canopy, Fascia } from "@/flavors/timetable/components/site/furniture";
import { Page } from "@/flavors/timetable/components/site/page";
import { SceneView } from "@/flavors/timetable/components/site/scene-view";
import { TicketPoster } from "@/flavors/timetable/components/site/view-posters";
import { Button, Container, RichText } from "@/flavors/timetable/components/ui";
import { lineVar } from "@/flavors/timetable/components/ui/line-badge";
import { departures } from "@/flavors/timetable/lib/board";
import { orNotInService } from "@/flavors/timetable/lib/not-in-service";
import {
  buildProjectNetwork,
  sharedStack,
} from "@/flavors/timetable/lib/project-network";
import { cssVars } from "@/flavors/timetable/lib/utils";

import { getProjects } from "@/lib/data";
import { orderProjectsForCatalog } from "@/lib/data/project-order";
import {
  loadProjectShowcase,
  projectMetadata,
  projectStaticParams,
} from "@/lib/data/project-page";
import { EXTERNAL_REL, safeHref } from "@/lib/safe-href";
import { backTypes, forwardTypes } from "@/lib/showcase/view-transition";
import { DirectionalTransition } from "@/components/semantic/showcase/view-transition";

type ProjectPageProps = { params: Promise<{ slug: string }> };

/**
 * Every project is prerendered; one published after the build renders on its
 * first request once the `project` tag is expired, then stays cached.
 */
export const dynamicParams = true;

export async function generateStaticParams() {
  return projectStaticParams();
}

export async function generateMetadata({
  params,
}: ProjectPageProps): Promise<Metadata> {
  const { slug } = await params;
  return orNotInService(await projectMetadata(slug));
}

/** A section's stop name: its heading, else where it falls on the run. */
const stopName = (heading: string | undefined, i: number) =>
  heading ?? (i === 0 ? "Boarding" : `Stop ${i + 1}`);

/**
 * One service, ridden end to end: the in-car strip map stays under the sign
 * band with a stop per section, the stack is the calling pattern, and the
 * end of the line is an interchange to the next project.
 */
export default async function ProjectPage({ params }: ProjectPageProps) {
  const { slug } = await params;
  const [page, all] = await Promise.all([
    loadProjectShowcase(slug, orderProjectsForCatalog),
    getProjects(),
  ]);
  if (!page) notFound();
  const { project, sections, figures, previous: prev, next } = page;

  const network = buildProjectNetwork(orderProjectsForCatalog(all));
  const station = network.stations.find((s) => s.slug === project.slug);
  const line = network.lines.find((l) => l.id === station?.lines[0]);
  const colour = line?.colour ?? 1;
  const status = departures[project.status];
  const platform = project.stack[0] ?? "Web";
  const links = [
    { label: "Board the live service", href: project.live },
    { label: "Source on GitHub", href: project.github },
  ].filter((link): link is { label: string; href: string } => !!link.href);
  // The end of the line is the last stop: the change to the next project.
  const stops = [
    ...sections.map((section, i) => ({
      id: section.id,
      name: stopName(section.heading, i),
    })),
    { id: "terminus", name: next ? `Change: ${next.name}` : "Terminus" },
  ];
  const change = next ? sharedStack(project.stack, next.stack) : [];

  return (
    <Page>
      <DirectionalTransition forward="tt-forward" back="tt-back">
        <Canopy
          platform="1"
          kicker={`Departure ${project.year ?? "-"}`}
          title={project.name}
          lede={project.tagline}
          meta={[
            {
              label: "Departs",
              value: project.year != null ? String(project.year) : "-",
            },
            { label: "Line", value: line ? `${line.name} line` : platform },
            {
              label: "Status",
              value: (
                <>
                  {status.label}
                  <span className="ml-2 font-mono text-mono-sm font-medium text-ink-soft">
                    {status.meaning}
                  </span>
                </>
              ),
            },
          ]}
          scene="project"
          board={`${project.name}|${project.year ?? ""}|${status.label}`}
        >
          {links.length > 0 ? (
            <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
              {links.map((link, i) => (
                <Button
                  key={link.href}
                  asChild
                  variant={i === 0 ? "primary" : "ghost"}
                  arrow={false}
                >
                  <a
                    href={safeHref(link.href)}
                    target="_blank"
                    rel={EXTERNAL_REL}
                    data-ticket-punch={
                      link.href === project.live ? "" : undefined
                    }
                  >
                    {link.label}
                    <span aria-hidden>↗</span>
                    <span className="sr-only"> (opens in a new tab)</span>
                  </a>
                </Button>
              ))}
              {project.live ? (
                <SceneView
                  id="ticket"
                  poster={<TicketPoster />}
                  className="h-16 w-24 max-sm:hidden"
                />
              ) : null}
            </div>
          ) : null}
        </Canopy>

        <StripMap
          className="mt-section"
          stops={stops}
          colour={colour}
          terminus={next?.name ?? "All departures"}
        />

        <Container className="mt-12 grid gap-x-6 gap-y-16 lg:grid-cols-12">
          <article
            aria-labelledby="ride-heading"
            className="min-w-0 lg:col-span-7"
          >
            <h2 id="ride-heading" className="sr-only">
              The ride
            </h2>
            {project.image ? (
              <Image
                src={project.image.url}
                alt={project.image.alt}
                width={project.image.width}
                height={project.image.height}
                placeholder={project.image.blurDataUrl ? "blur" : "empty"}
                {...(project.image.blurDataUrl !== undefined && {
                  blurDataURL: project.image.blurDataUrl,
                })}
                className="mb-12 h-auto w-full rounded-lg"
                sizes="(min-width: 64rem) 55vw, 100vw"
              />
            ) : null}
            <ol className="grid gap-14">
              {sections.map((section, i) => (
                <li
                  key={section.id}
                  id={section.id}
                  style={cssVars({ "--c": lineVar(colour) })}
                  className="relative scroll-mt-[calc(var(--header-height)+6rem)] pl-10"
                >
                  <span
                    aria-hidden
                    className="absolute top-1 bottom-[-3.5rem] left-[0.6875rem] w-1.5 rounded-full bg-(--c) [li:last-child>&]:bottom-0"
                  />
                  <span
                    aria-hidden
                    className="absolute top-0.5 left-0 size-7 rounded-full border-[4px] border-ink bg-surface"
                  />
                  <h3 className="font-mono text-mono-sm leading-7 font-bold tracking-[0.08em] text-ink-soft uppercase">
                    <span className="text-ink">
                      {String(i + 1).padStart(2, "0")}
                    </span>{" "}
                    {stopName(section.heading, i)}
                  </h3>
                  <RichText value={section.body} className="mt-3 text-lead" />
                </li>
              ))}
            </ol>
            {figures.length > 0 ? (
              <div className="mt-14 grid gap-6 sm:grid-cols-2">
                {figures.map((figure) => (
                  <figure key={figure.id}>
                    <Image
                      src={figure.image.url}
                      alt={figure.image.alt}
                      width={figure.image.width}
                      height={figure.image.height}
                      className="h-auto w-full rounded-md"
                      sizes="(min-width: 64rem) 28vw, 100vw"
                    />
                    {figure.caption ? (
                      <figcaption className="mt-2 font-mono text-mono-xs text-ink-soft">
                        {figure.caption}
                      </figcaption>
                    ) : null}
                  </figure>
                ))}
              </div>
            ) : null}
          </article>
          <section
            aria-labelledby="calling-heading"
            className="lg:col-span-4 lg:col-start-9"
          >
            <Fascia
              id="calling-heading"
              title="Calling at"
              aside={`${project.stack.length} stops`}
            />
            <CallingPattern stops={project.stack} bogie className="mt-6" />
          </section>
        </Container>

        <Container
          as="nav"
          id="terminus"
          aria-label="Other departures"
          className="mt-section scroll-mt-[calc(var(--header-height)+6rem)]"
        >
          <div
            style={cssVars({ "--c": lineVar(colour) })}
            className="rounded-lg bg-sign p-5 text-on-sign sm:p-7 dark:shadow-[0_0_0_1px_var(--color-rule)]"
          >
            <p className="flex items-center gap-3 font-mono text-mono-xs font-semibold tracking-[0.1em] text-on-sign-soft uppercase">
              <span aria-hidden className="h-1.5 w-10 rounded-full bg-(--c)" />
              This service terminates here
            </p>
            {next ? (
              <Link
                href={`/projects/${next.slug}`}
                transitionTypes={forwardTypes()}
                data-transition="forward"
                className="group mt-4 grid min-h-11 grid-cols-[auto_minmax(0,1fr)] items-center gap-4"
              >
                <span
                  aria-hidden
                  className="grid size-12 place-items-center rounded-[4px] bg-signal text-2xl font-extrabold text-signal-ink"
                >
                  →
                </span>
                <span className="min-w-0">
                  <span className="block font-mono text-mono-xs font-semibold tracking-[0.08em] text-on-sign-soft uppercase">
                    {change.length > 0
                      ? `Change here for the ${change[0]} line to`
                      : "Change here for"}
                  </span>
                  <span className="block text-h3 leading-tight font-extrabold fine:group-hover:underline">
                    {next.name}
                  </span>
                </span>
              </Link>
            ) : null}
            <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-board-rule pt-4">
              {prev ? (
                <Link
                  href={`/projects/${prev.slug}`}
                  transitionTypes={backTypes()}
                  data-transition="back"
                  className="group inline-flex min-h-11 items-center gap-3"
                >
                  <span
                    aria-hidden
                    className="grid size-8 place-items-center rounded-[3px] border-2 border-current font-bold"
                  >
                    ←
                  </span>
                  <span>
                    <span className="block font-mono text-mono-xs tracking-[0.08em] text-on-sign-soft uppercase">
                      Previous departure
                    </span>
                    <span className="font-bold fine:group-hover:underline">
                      {prev.name}
                    </span>
                  </span>
                </Link>
              ) : (
                <span />
              )}
              <Link
                href="/projects"
                transitionTypes={backTypes()}
                data-transition="back"
                className="inline-flex min-h-11 items-center gap-2 border-b-2 border-current leading-none font-bold"
              >
                The whole network
              </Link>
            </div>
          </div>
        </Container>
      </DirectionalTransition>
    </Page>
  );
}
