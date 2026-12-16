import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Page } from "@/flavors/runout/components/site/page";
import { Stage } from "@/flavors/runout/components/stage/stage";
import { buttonClass } from "@/flavors/runout/components/ui/button";
import { Container } from "@/flavors/runout/components/ui/container";
import { actionLinkClass } from "@/flavors/runout/components/ui/link-class";
import { RichText } from "@/flavors/runout/components/ui/rich-text";
import { boardOf, getCatalogue } from "@/flavors/runout/lib/catalogue";
import { sideName, yearLabel, type Side } from "@/flavors/runout/lib/release";
import { bandItem } from "@/flavors/runout/lib/stage";

import { projectMetadata, projectStaticParams } from "@/lib/data/project-page";
import { EXTERNAL_REL, safeHref } from "@/lib/safe-href";

export const generateStaticParams = projectStaticParams;

export async function generateMetadata({
  params,
}: PageProps<"/f/runout/projects/[slug]">): Promise<Metadata> {
  return projectMetadata((await params).slug);
}

const SIDES: Side[] = ["A", "B"];

/**
 * One release: the record out of its sleeve on the turntable, the credits
 * (catalogue and matrix numbers, the year, the pressing), the sleeve notes
 * (the case study) and the personnel, which is the stack, one track a side.
 */
export default async function ReleasePage({
  params,
}: PageProps<"/f/runout/projects/[slug]">) {
  const { slug } = await params;
  const { site, label, releases, projects } = await getCatalogue();
  const index = releases.findIndex((r) => r.slug === slug);
  const release = releases[index];
  const project = projects[index];
  if (!release || !project) notFound();
  const prev = releases[index - 1];
  const next = releases[index + 1];
  const board = boardOf([release], 0, site.name, site.initials);

  const links = [
    { label: "Open it live", href: safeHref(project.live) },
    { label: "Source on GitHub", href: safeHref(project.github) },
  ].filter((link): link is { label: string; href: string } => !!link.href);

  const credits = [
    { label: "Catalogue no.", value: release.catalogue },
    { label: "Released", value: yearLabel(release.year) },
    { label: "Pressing", value: release.pressing.word },
    { label: "Matrix, side A", value: release.matrix.A },
    { label: "Matrix, side B", value: release.matrix.B },
    { label: "Label", value: label },
  ];

  return (
    <Page>
      <Container className="pt-[clamp(2.5rem,1.5rem+4vw,6rem)]">
        <p className="mono">
          <span className="text-ink">{release.catalogue}</span>{" "}
          <span aria-hidden>/</span> Release {release.n} of {releases.length}
        </p>
        <div className="mt-6 grid gap-x-12 gap-y-8 lg:grid-cols-12 lg:items-end">
          <h1 className="-ml-[0.05em] text-display [overflow-wrap:anywhere] lg:col-span-8">
            {release.title}
          </h1>
          <div className="lg:col-span-4">
            <p className="max-w-[34ch] text-lead text-soft">
              {release.tagline}
            </p>
            {links.length > 0 ? (
              <div data-print="hide" className="mt-6 flex flex-wrap gap-3">
                {links.map((link, i) => (
                  <a
                    key={link.href}
                    href={link.href}
                    target="_blank"
                    rel={EXTERNAL_REL}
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
          </div>
        </div>
      </Container>

      <Container className="mt-[clamp(2.5rem,1.5rem+3vw,4.5rem)] grid gap-x-12 gap-y-10 lg:grid-cols-12 lg:items-start">
        <Stage route="project" board={board} className="lg:col-span-8" />
        <section aria-labelledby="credits-heading" className="lg:col-span-4">
          <h2 id="credits-heading" className="mono">
            Credits
          </h2>
          <dl className="mt-3 border-t border-line-strong">
            {credits.map((item) => (
              <div
                key={item.label}
                className="grid grid-cols-[8.5rem_minmax(0,1fr)] gap-x-4 border-b border-line py-3"
              >
                <dt className="mono">{item.label}</dt>
                <dd className="text-sm [overflow-wrap:anywhere]">
                  {item.value}
                </dd>
              </div>
            ))}
          </dl>
        </section>
      </Container>

      <Container className="mt-section grid gap-x-12 gap-y-16 lg:grid-cols-12">
        <section
          aria-labelledby="notes-heading"
          className="min-w-0 lg:col-span-7"
        >
          <h2 id="notes-heading" className="mono">
            Sleeve notes
          </h2>
          {project.image ? (
            <figure className="print-keep mt-6 bg-sunk p-[clamp(0.5rem,0.3rem+1vw,1.25rem)]">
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
            </figure>
          ) : null}
          <RichText
            value={project.description}
            className="mt-6 text-lead first-letter:font-light"
          />
        </section>
        <section
          aria-labelledby="personnel-heading"
          className="lg:col-span-4 lg:col-start-9"
        >
          <h2 id="personnel-heading" className="mono">
            Personnel
          </h2>
          {SIDES.map((side) => {
            const tracks = release.tracks[side];
            return (
              <div key={side} className="mt-6 first-of-type:mt-3">
                <h3 className="border-b border-line-strong pb-2 text-sm font-medium tracking-normal">
                  {sideName(side)}
                </h3>
                {tracks.length > 0 ? (
                  <ol>
                    {tracks.map((track) => (
                      <li
                        key={track.code}
                        data-scene-item={bandItem(track.code)}
                        className="grid grid-cols-[2.5rem_minmax(0,1fr)] items-baseline border-b border-line py-3 transition-colors duration-(--duration-ui) fine:hover:text-accent"
                      >
                        <span className="mono">{track.code}</span>
                        <span className="text-lead [overflow-wrap:anywhere]">
                          {track.name}
                        </span>
                      </li>
                    ))}
                  </ol>
                ) : (
                  <p className="border-b border-line py-3 text-sm text-soft">
                    A blank side: nothing credited.
                  </p>
                )}
              </div>
            );
          })}
        </section>
      </Container>

      <Container
        as="nav"
        aria-label="Neighbouring releases"
        className="mt-section"
        data-print="hide"
      >
        <div className="grid gap-4 border-t border-line-strong pt-5 sm:grid-cols-3">
          {prev ? (
            <Link
              href={`/projects/${prev.slug}`}
              className="group grid min-h-11 content-start gap-1"
            >
              <span className="mono">
                <span aria-hidden>← </span>
                {prev.catalogue}
              </span>
              <span className="text-lead fine:group-hover:text-accent">
                {prev.title}
              </span>
            </Link>
          ) : (
            <span />
          )}
          <Link
            href="/projects"
            className={`${actionLinkClass} self-center sm:justify-self-center`}
          >
            Back to the catalogue
          </Link>
          {next ? (
            <Link
              href={`/projects/${next.slug}`}
              className="group grid min-h-11 content-start gap-1 sm:text-right"
            >
              <span className="mono">
                {next.catalogue}
                <span aria-hidden> →</span>
              </span>
              <span className="text-lead fine:group-hover:text-accent">
                {next.title}
              </span>
            </Link>
          ) : null}
        </div>
      </Container>
    </Page>
  );
}
