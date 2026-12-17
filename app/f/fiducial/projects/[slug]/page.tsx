import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChamberPlate } from "@/flavors/fiducial/components/chamber/chamber-plate";
import { EventGlyph } from "@/flavors/fiducial/components/chamber/event-glyph";
import { Page } from "@/flavors/fiducial/components/site/page";
import { buttonClass } from "@/flavors/fiducial/components/ui/button";
import { Container } from "@/flavors/fiducial/components/ui/container";
import { actionLinkClass } from "@/flavors/fiducial/components/ui/link-class";
import { PageHeader } from "@/flavors/fiducial/components/ui/page-header";
import { RichText } from "@/flavors/fiducial/components/ui/rich-text";
import {
  REGIME_NAME,
  STATUS_NAME,
  topology,
  topologyInWords,
} from "@/flavors/fiducial/lib/chamber/events";
import { figureOf } from "@/flavors/fiducial/lib/chamber/model";
import { collection, projectHref } from "@/flavors/fiducial/lib/collection";

import { orderProjectsForCatalog } from "@/lib/data/project-order";
import {
  loadProjectPage,
  projectMetadata,
  projectStaticParams,
} from "@/lib/data/project-page";
import { safeHref } from "@/lib/safe-href";

type Props = { params: Promise<{ slug: string }> };

/**
 * Every project is prerendered; one published after the build renders on its
 * first request once the `project` tag is expired, then stays cached.
 */
export const dynamicParams = true;

export const generateStaticParams = projectStaticParams;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return projectMetadata((await params).slug);
}

/** One event, ringed on the plate: its story, its tools and its neighbours. */
export default async function ProjectPage({ params }: Props) {
  const { slug } = await params;
  const result = await loadProjectPage(slug, orderProjectsForCatalog);
  if (!result) notFound();
  const { project, projects, index, previous: prev, next } = result;
  const c = collection(projects);
  const event = c.events[index];
  if (!event) notFound();

  const links = [
    { label: "See it live", href: project.live },
    { label: "Source on GitHub", href: project.github },
  ].filter((link): link is { label: string; href: string } => !!link.href);

  return (
    <Page>
      <PageHeader
        part={`Event ${figureOf(index)} of ${figureOf(c.events.length - 1)}`}
        title={project.name}
        lede={project.tagline}
        meta={[
          { label: "Made", value: event.year ?? "Undated" },
          {
            label: "Status",
            value: STATUS_NAME[event.status] ?? event.status,
          },
          { label: "Topology", value: topology(event) },
        ]}
      >
        {links.length > 0 ? (
          <div className="mt-9 flex flex-wrap gap-3">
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
      </PageHeader>

      <figure className="fd-figure mt-[clamp(2.5rem,1rem+4vw,5rem)]">
        <ChamberPlate
          sources={c.sources}
          focus={index}
          route="project"
          idPrefix="project"
          view={3}
        />
        <figcaption className="mt-5 max-w-[60ch] text-sm text-soft">
          <span className="text-ink">Event {figureOf(index)}</span>, ringed in
          the scanner&rsquo;s red pencil where it happened among the others.
        </figcaption>
      </figure>

      <Container className="mt-section grid gap-x-12 gap-y-14 lg:grid-cols-12">
        <section aria-labelledby="story-heading" className="lg:col-span-7">
          <h2 id="story-heading" className="label">
            About the work
          </h2>
          {project.image ? (
            <div className="mt-6">
              <Image
                src={project.image.url}
                alt={project.image.alt}
                width={project.image.width}
                height={project.image.height}
                placeholder={project.image.blurDataUrl ? "blur" : "empty"}
                {...(project.image.blurDataUrl !== undefined && {
                  blurDataURL: project.image.blurDataUrl,
                })}
                sizes="(min-width: 64rem) 55vw, 100vw"
                className="h-auto w-full"
              />
            </div>
          ) : null}
          <RichText value={project.description} className="mt-6 text-lead" />
        </section>
        <aside
          aria-labelledby="event-heading"
          className="grid content-start gap-6 lg:col-span-4 lg:col-start-9"
        >
          <h2 id="event-heading" className="label">
            The event
          </h2>
          <div className="grid grid-cols-[5rem_minmax(0,1fr)] items-center gap-5 border-t border-line pt-5">
            <EventGlyph event={event} className="size-20" />
            <p className="text-sm text-soft">
              {topologyInWords(event)}, {REGIME_NAME[event.regime]},{" "}
              {event.year ?? "undated"}.{" "}
              {project.stack.length > 0
                ? `The prongs are read from the ${project.stack.length} ${project.stack.length === 1 ? "tool" : "tools"} below.`
                : "The fewest prongs: no tools are named."}
            </p>
          </div>
          {project.stack.length > 0 ? (
            <div>
              <p className="label">Made with</p>
              <ul className="mt-2 grid grid-cols-2 gap-x-5 border-t border-line">
                {project.stack.map((item) => (
                  <li
                    key={item}
                    className="border-b border-line py-2.5 text-sm"
                  >
                    {item}
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </aside>
      </Container>

      <Container
        as="nav"
        aria-label="Neighbouring events"
        className="mt-section"
      >
        <div className="grid gap-4 border-t border-line-strong pt-6 sm:grid-cols-3">
          {prev ? (
            <Link
              href={projectHref(prev.slug)}
              className="group grid min-h-11 content-start gap-1"
            >
              <span className="label">← Event {figureOf(index - 1)}</span>
              <span className="text-h3 transition-colors duration-(--duration-ui) fine:group-hover:text-accent">
                {prev.name}
              </span>
            </Link>
          ) : (
            <span />
          )}
          <Link
            href="/projects"
            className={`${actionLinkClass} self-center sm:justify-self-center`}
          >
            The whole plate
          </Link>
          {next ? (
            <Link
              href={projectHref(next.slug)}
              className="group grid min-h-11 content-start gap-1 sm:text-right"
            >
              <span className="label">Event {figureOf(index + 1)} →</span>
              <span className="text-h3 transition-colors duration-(--duration-ui) fine:group-hover:text-accent">
                {next.name}
              </span>
            </Link>
          ) : null}
        </div>
      </Container>
    </Page>
  );
}
