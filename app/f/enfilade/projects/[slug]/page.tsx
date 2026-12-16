import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { RoomPlate } from "@/flavors/enfilade/components/plates/room-plate";
import { buttonClass } from "@/flavors/enfilade/components/primitives/button";
import { Container } from "@/flavors/enfilade/components/primitives/container";
import { RichText } from "@/flavors/enfilade/components/primitives/rich-text";
import { Stage } from "@/flavors/enfilade/components/scene/stage";
import { Page } from "@/flavors/enfilade/components/site/page";
import { Collection } from "@/flavors/enfilade/components/works/wall-label";
import {
  catalogueNumber,
  exhibits,
  medium,
  pad2,
  roman,
} from "@/flavors/enfilade/lib/gallery";
import { encodePlan, type Station } from "@/flavors/enfilade/lib/scene/hall";

import { orderProjectsForCatalog } from "@/lib/data/project-order";
import {
  loadProjectPage,
  projectMetadata,
  projectStaticParams,
} from "@/lib/data/project-page";
import { safeHref } from "@/lib/safe-href";

type Props = { params: Promise<{ slug: string }> };

export const generateStaticParams = projectStaticParams;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return projectMetadata((await params).slug);
}

/**
 * A work's catalogue entry: the work in its bay under its own light, the
 * entry's tombstone lines, the essay, its materials, and the works hung
 * either side.
 */
export default async function ProjectPage({ params }: Props) {
  const { slug } = await params;
  const result = await loadProjectPage(slug, orderProjectsForCatalog);
  if (!result) notFound();
  const { project, projects, index, previous: prev, next } = result;
  const all = exhibits(projects);
  const exhibit = all[index];
  if (!exhibit) notFound();
  const n = exhibit.n;
  const works = all.map(({ form, material, height }) => ({
    form,
    material,
    height,
  }));
  const plan = encodePlan({ focus: n, works });
  const station: Station = { kind: "work", n, side: exhibit.side };

  const links = [
    { label: "Visit the work", href: project.live },
    { label: "Source on GitHub", href: project.github },
  ].filter((link): link is { label: string; href: string } => !!link.href);

  return (
    <Page>
      <article aria-labelledby="entry-heading">
        <Container className="grid gap-x-14 gap-y-10 pt-[clamp(2rem,1rem+3vw,4.5rem)] lg:grid-cols-12 lg:items-end">
          <figure className="m-0 lg:col-span-7">
            <div className="relative aspect-[4/5] overflow-hidden max-lg:bg-sunk sm:aspect-[16/11]">
              <div className="absolute inset-0 lg:hidden">
                <RoomPlate
                  id="entry-mobile"
                  tight
                  station={station}
                  works={works}
                  focus={n}
                  width={900}
                  height={1000}
                  className="size-full"
                />
              </div>
              <div data-print="hide" className="absolute inset-0 max-lg:hidden">
                <Stage
                  route="project"
                  plan={plan}
                  poster={
                    <RoomPlate
                      id="entry-stage"
                      station={station}
                      works={works}
                      focus={n}
                      width={1600}
                      height={1100}
                      className="size-full"
                    />
                  }
                />
              </div>
            </div>
            <figcaption className="mt-3 flex justify-between gap-4 text-sm text-soft">
              <span>Installation view, Gallery I, bay {roman(n)}</span>
              <span className="smallcaps">
                {catalogueNumber(n)} of {pad2(all.length)}
              </span>
            </figcaption>
          </figure>

          <div className="min-w-0 lg:col-span-5 lg:pb-10">
            <p className="smallcaps">
              Catalogue entry <span aria-hidden>·</span> {catalogueNumber(n)}
            </p>
            <h1
              id="entry-heading"
              className="mt-5 -ml-[0.03em] work-title text-display [overflow-wrap:anywhere]"
            >
              {project.name}
            </h1>
            <p className="mt-6 max-w-[34ch] font-display text-statement">
              {project.tagline}
            </p>
            <dl className="mt-9 grid grid-cols-[7rem_minmax(0,1fr)] gap-x-4 gap-y-3 border-t border-line pt-5 text-[1rem]">
              <dt className="pt-1 smallcaps">Year</dt>
              <dd>{project.year ?? "Undated"}</dd>
              <dt className="pt-1 smallcaps">Medium</dt>
              <dd>{medium(project.stack)}</dd>
              <dt className="pt-1 smallcaps">Collection</dt>
              <dd>
                <Collection status={project.status} />
              </dd>
              <dt className="pt-1 smallcaps">Hung</dt>
              <dd>
                Bay {roman(n)}, {exhibit.side === -1 ? "left" : "right"} wall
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
          </div>
        </Container>

        <Container className="mt-section grid gap-x-14 gap-y-12 lg:grid-cols-12">
          <section
            aria-labelledby="essay-heading"
            className="lg:col-span-7 lg:col-start-1"
          >
            <h2 id="essay-heading" className="smallcaps">
              Catalogue essay
            </h2>
            <RichText
              value={project.description}
              className="mt-6 font-display text-[clamp(1.375rem,1.1rem+0.8vw,1.75rem)] leading-[1.38] first-letter:float-left first-letter:mt-1 first-letter:mr-3 first-letter:text-[4.25em] first-letter:leading-[0.8]"
            />
            {project.image ? (
              <figure className="m-0 mt-12">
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
                <figcaption className="mt-3 text-sm text-soft">
                  <cite>{project.name}</cite>, as built.
                </figcaption>
              </figure>
            ) : null}
          </section>
          <section
            aria-labelledby="materials-heading"
            className="lg:col-span-4 lg:col-start-9"
          >
            <h2 id="materials-heading" className="smallcaps">
              Materials, {project.stack.length} in all
            </h2>
            <ol className="mt-6 border-t border-line-strong">
              {project.stack.map((item, i) => (
                <li
                  key={item}
                  className="grid grid-cols-[2.25rem_minmax(0,1fr)] items-baseline border-b border-line py-3"
                >
                  <span aria-hidden className="numeral-italic text-faint">
                    {i + 1}.
                  </span>
                  <span className="text-lead">{item}</span>
                </li>
              ))}
            </ol>
          </section>
        </Container>
      </article>

      <Container
        as="nav"
        aria-label="Works hung either side"
        className="mt-section"
      >
        <div className="grid gap-6 border-t border-line-strong pt-6 sm:grid-cols-3">
          {prev ? (
            <Link
              href={`/projects/${prev.slug}`}
              className="group grid min-h-11 content-start gap-1"
            >
              <span className="smallcaps">← {catalogueNumber(n - 1)}</span>
              <span className="work-title text-[1.75rem] leading-tight transition-colors duration-(--duration-ui) fine:group-hover:text-patina">
                {prev.name}
              </span>
            </Link>
          ) : (
            <span />
          )}
          <Link
            href="/projects"
            className="inline-flex min-h-11 items-center self-center text-soft underline decoration-line-strong underline-offset-[0.3em] sm:justify-self-center fine:hover:text-ink"
          >
            The whole catalogue
          </Link>
          {next ? (
            <Link
              href={`/projects/${next.slug}`}
              className="group grid min-h-11 content-start gap-1 sm:text-right"
            >
              <span className="smallcaps">{catalogueNumber(n + 1)} →</span>
              <span className="work-title text-[1.75rem] leading-tight transition-colors duration-(--duration-ui) fine:group-hover:text-patina">
                {next.name}
              </span>
            </Link>
          ) : null}
        </div>
      </Container>
    </Page>
  );
}
