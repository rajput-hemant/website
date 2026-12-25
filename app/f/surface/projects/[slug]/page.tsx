import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { NavToggle } from "@/flavors/surface/components/instruments/nav-toggle";
import {
  StripGear,
  yearSpan,
} from "@/flavors/surface/components/projects/console";
import { readingSeconds } from "@/flavors/surface/components/projects/reading";
import { lamp } from "@/flavors/surface/components/projects/status";
import { Transport } from "@/flavors/surface/components/projects/transport";
import { Page } from "@/flavors/surface/components/site/page";
import {
  KeyLink,
  Led,
  Legend,
  LegendRow,
} from "@/flavors/surface/components/ui/primitives";
import { RichText } from "@/flavors/surface/components/ui/rich-text";
import { pad2, Seg } from "@/flavors/surface/components/ui/seg";

import { projectStatusLabels } from "@/lib/data/labels";
import {
  loadProjectShowcase,
  projectMetadata,
  projectStaticParams,
} from "@/lib/data/project-page";
import {
  backTypes,
  forwardTypes,
  transitionName,
} from "@/lib/showcase/view-transition";
import { SharedTransition } from "@/components/semantic/showcase/view-transition";

type ProjectPageProps = { params: Promise<{ slug: string }> };

/**
 * Every project is prerendered; one published after the build renders on its
 * first request once the `project` tag is expired, then stays cached.
 */
export const dynamicParams = true;

export function generateStaticParams() {
  return projectStaticParams();
}

export async function generateMetadata({
  params,
}: ProjectPageProps): Promise<Metadata> {
  return projectMetadata((await params).slug);
}

const TAPE = "tape";

/**
 * One channel soloed. Its strip widens into the rack on the left (the same
 * strip that was on the console, morphing across), the notes run as a tape
 * on the right, and the transport above them plays, stops and locates the
 * tape's sections. Scrolling and the transport stay in step.
 */
export default async function ProjectPage({ params }: ProjectPageProps) {
  const { slug } = await params;
  const data = await loadProjectShowcase(slug);
  if (!data) notFound();
  const { project, projects, index, previous: prev, next } = data;
  const { sections, figures } = data;

  const state = lamp[project.status];
  const span = yearSpan(projects);
  const links = [
    { label: "Source", href: project.github },
    { label: "Live", href: project.live },
  ].filter((link): link is { label: string; href: string } => !!link.href);
  const tape = sections.map((section) => ({
    id: section.id,
    heading: section.heading,
    seconds: readingSeconds(section.body),
  }));

  return (
    <Page className="px-4 md:px-6 lg:px-12">
      <header className="pt-6 pb-8 md:pt-8 lg:pb-10">
        <div className="seam-b flex flex-wrap justify-between gap-x-4 gap-y-1.5 pb-3">
          <Legend>
            <LegendRow parts={["Channel 01", "Solo"]} />
          </Legend>
          <Legend>
            Preset {pad2(index + 1)} of {pad2(projects.length)}
          </Legend>
        </div>
        <div className="mt-6 grid gap-x-10 gap-y-6 md:mt-8 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-end">
          <div>
            <h1 className="-ml-[0.04em] text-display tracking-[-0.022em]">
              {project.name}
            </h1>
            <p className="mt-5 max-w-[44ch] text-lead font-medium tracking-[-0.006em] text-ink">
              {project.tagline}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5 lg:justify-end">
            <p className="legend mr-2 inline-flex items-center gap-2">
              <Led on={state.on} pulse={state.pulse} />
              {projectStatusLabels[project.status]}
            </p>
            {links.map((link) => (
              <KeyLink key={link.href} href={link.href} data-print="hide">
                {link.label}
              </KeyLink>
            ))}
            {links.length > 0 && (
              <ul className="hidden text-sm print:block">
                {links.map((link) => (
                  <li key={link.href}>
                    {link.label}: {link.href}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </header>

      {/* The rail after the notes sits in their column, under them, so a tall
          rack leaves no band above it. */}
      <div className="grid items-start gap-8 lg:grid-cols-[17rem_minmax(0,1fr)] lg:grid-rows-[auto_1fr] xl:gap-x-12">
        {/* On phones the notes come first; the rack follows them. */}
        <aside
          aria-labelledby="spec"
          className="solo-rack max-lg:order-2 lg:sticky lg:top-[calc(var(--header-height)+1rem)] lg:col-start-1 lg:row-span-2 lg:row-start-1"
        >
          <SharedTransition
            name={transitionName("preset", project.slug)}
            share="preset-morph"
          >
            <StripGear
              project={project}
              index={index}
              span={span}
              solo
              className="max-lg:hidden"
            />
          </SharedTransition>
          <div className="rating-plate px-4 py-3.5">
            <h2 id="spec" className="legend border-b border-black/25 pb-2">
              Spec sheet
            </h2>
            <dl className="mt-3 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 text-sm">
              <dt className="legend text-[0.6875rem] leading-[1.6]">Preset</dt>
              <dd className="font-medium">{pad2(index + 1)}</dd>
              <dt className="legend text-[0.6875rem] leading-[1.6]">Year</dt>
              <dd className="font-medium">{project.year ?? "-"}</dd>
              <dt className="legend text-[0.6875rem] leading-[1.6]">Status</dt>
              <dd className="font-medium">
                {projectStatusLabels[project.status]}
              </dd>
              {project.stack.length > 0 && (
                <>
                  <dt className="legend text-[0.6875rem] leading-[1.6]">
                    Stack
                  </dt>
                  <dd>
                    <ul className="font-medium">
                      {project.stack.map((item) => (
                        <li key={item}>{item}</li>
                      ))}
                    </ul>
                  </dd>
                </>
              )}
            </dl>
          </div>
        </aside>

        <div className="min-w-0 max-lg:order-1 lg:col-start-2 lg:row-start-1">
          {project.image && (
            <figure className="mod mb-6 p-3">
              <div className="glass overflow-hidden p-1.5">
                <Image
                  src={project.image.url}
                  alt={project.image.alt}
                  width={project.image.width}
                  height={project.image.height}
                  placeholder={project.image.blurDataUrl ? "blur" : "empty"}
                  {...(project.image.blurDataUrl !== undefined && {
                    blurDataURL: project.image.blurDataUrl,
                  })}
                  sizes="(min-width: 64rem) 60vw, 100vw"
                  className="block h-auto w-full rounded-[3px]"
                />
              </div>
              <figcaption className="legend px-1 pt-3">
                {project.image.alt}
              </figcaption>
            </figure>
          )}

          {tape.length > 0 && (
            <Transport
              sections={tape}
              article={TAPE}
              className="z-10 lg:sticky lg:top-[calc(var(--header-height)+0.5rem)]"
            />
          )}

          <article id={TAPE} aria-labelledby="notes" className="tape mt-8">
            <h2 id="notes" className="sr-only">
              Notes
            </h2>
            {sections.map((section, i) => (
              <section
                key={section.id}
                id={section.id}
                aria-labelledby={
                  section.heading ? `${section.id}-h` : undefined
                }
                aria-label={
                  section.heading ? undefined : `Section ${pad2(i + 1)}`
                }
                className="tape-section"
              >
                <div aria-hidden className="tape-mark">
                  <span className="glass px-1.5 py-1">
                    <Seg value={pad2(i + 1)} className="h-5" />
                  </span>
                </div>
                <div className="min-w-0">
                  {section.heading && (
                    <h3
                      id={`${section.id}-h`}
                      className="mb-3 text-h3 tracking-[-0.012em]"
                    >
                      {section.heading}
                    </h3>
                  )}
                  <RichText value={section.body} />
                </div>
              </section>
            ))}
          </article>

          {figures.length > 0 && (
            <section aria-labelledby="figures" className="mt-12">
              <h2 id="figures" className="legend seam-b mb-6 pb-3">
                Figures
              </h2>
              <div className="grid gap-6 sm:grid-cols-2">
                {figures.map((figure) => (
                  <figure key={figure.id} className="mod p-2.5">
                    <div className="glass overflow-hidden p-1">
                      <Image
                        src={figure.image.url}
                        alt={figure.image.alt}
                        width={figure.image.width}
                        height={figure.image.height}
                        sizes="(min-width: 64rem) 30vw, 100vw"
                        className="block h-auto w-full rounded-[3px]"
                      />
                    </div>
                    {figure.caption && (
                      <figcaption className="legend px-1 pt-2.5">
                        {figure.caption}
                      </figcaption>
                    )}
                  </figure>
                ))}
              </div>
            </section>
          )}
        </div>

        <nav
          aria-label="Other presets"
          data-print="hide"
          className="seam-t mt-8 grid grid-cols-2 items-center gap-3 pt-6 max-lg:order-3 sm:flex sm:flex-wrap sm:justify-between lg:col-start-2 lg:row-start-2"
        >
          {prev ? (
            <Link
              href={`/projects/${prev.slug}`}
              transitionTypes={backTypes()}
              className="key justify-self-start text-left"
            >
              <span aria-hidden>←</span> {pad2(index)} {prev.name}
            </Link>
          ) : (
            <span />
          )}
          <div className="col-span-2 row-start-2 flex items-center justify-center gap-3">
            <span className="grid justify-items-center gap-0.5">
              <NavToggle
                key={project.slug}
                prev={prev && `/projects/${prev.slug}`}
                next={next && `/projects/${next.slug}`}
              />
              <span
                aria-hidden
                className="legend flex w-32 justify-between px-2 text-[0.625rem]"
              >
                <span>Prev</span>
                <span>Next</span>
              </span>
            </span>
            <Link
              href="/projects"
              transitionTypes={backTypes()}
              className="key"
            >
              All presets
            </Link>
          </div>
          {next ? (
            <Link
              href={`/projects/${next.slug}`}
              transitionTypes={forwardTypes()}
              className="key justify-self-end text-right"
            >
              {pad2(index + 2)} {next.name} <span aria-hidden>→</span>
            </Link>
          ) : (
            <Legend as="span" className="self-center justify-self-end">
              Last preset
            </Legend>
          )}
        </nav>
      </div>
    </Page>
  );
}
