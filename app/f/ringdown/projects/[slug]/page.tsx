import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { FigureNumbers } from "@/flavors/ringdown/components/harmonograph/figure-caption";
import {
  FigureDefs,
  FigureDrawing,
} from "@/flavors/ringdown/components/harmonograph/figure-defs";
import { Instrument } from "@/flavors/ringdown/components/harmonograph/instrument";
import { Page } from "@/flavors/ringdown/components/site/page";
import { buttonClass } from "@/flavors/ringdown/components/ui/button";
import { Container } from "@/flavors/ringdown/components/ui/container";
import { actionLinkClass } from "@/flavors/ringdown/components/ui/link-class";
import { PageHeader } from "@/flavors/ringdown/components/ui/page-header";
import { RichText } from "@/flavors/ringdown/components/ui/rich-text";
import { collection, projectHref } from "@/flavors/ringdown/lib/collection";
import { figureItem } from "@/flavors/ringdown/lib/harmonograph/board";
import {
  dampingText,
  endingOf,
  phaseText,
  plateOf,
  ratioText,
  STATUS_NAME,
  type Figure,
} from "@/flavors/ringdown/lib/harmonograph/figure";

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

/** A neighbouring plate: its figure small, its number and its name. */
function Neighbour({
  figure,
  label,
  end,
}: {
  figure: Figure;
  label: string;
  end?: boolean;
}) {
  return (
    <Link
      href={projectHref(figure.slug)}
      data-scene-item={figureItem(figure.index)}
      className={`rd-plate-link group grid min-h-11 grid-cols-[4.5rem_minmax(0,1fr)] items-center gap-4 ${end ? "sm:grid-cols-[minmax(0,1fr)_4.5rem] sm:text-right" : ""}`}
    >
      <span
        className={`rd-sheet relative block aspect-square ${end ? "sm:order-2" : ""}`}
      >
        <FigureDrawing
          index={figure.index}
          className="absolute inset-[8%] block size-[84%]"
        />
      </span>
      <span className="grid gap-1">
        <span className="label">{label}</span>
        <span className="rd-plate-name text-h3">
          {figure.name || "Untitled"}
        </span>
      </span>
    </Link>
  );
}

/** One plate: its figure on the instrument, its story, its numbers and its neighbours. */
export default async function ProjectPage({ params }: Props) {
  const { slug } = await params;
  const result = await loadProjectPage(slug, orderProjectsForCatalog);
  if (!result) notFound();
  const { project, projects, index } = result;
  const c = collection(projects);
  const figure = c.figures[index];
  if (!figure) notFound();
  const prev = c.figures[index - 1];
  const next = c.figures[index + 1];
  const count = c.figures.length;

  const links = [
    { label: "See it live", href: project.live },
    { label: "Source on GitHub", href: project.github },
  ].filter((link): link is { label: string; href: string } => !!link.href);

  const facts: { term: string; value: string }[] = [
    { term: "Ratio", value: ratioText(figure) },
    { term: "Phase", value: phaseText(figure) },
    { term: "Damping", value: `${dampingText(figure)} a swing` },
    { term: "Swings", value: String(figure.swings) },
    { term: "Pendulums", value: figure.table ? "Three" : "Two" },
    {
      term: "Left at the lift",
      value: `${Math.round(figure.rest * 100)}% of the swing`,
    },
  ];

  return (
    <Page>
      <FigureDefs figures={c.figures} />
      <PageHeader
        part={`Plate ${plateOf(index)} of ${plateOf(count - 1)}`}
        title={project.name}
        lede={project.tagline}
        meta={[
          { label: "Made", value: figure.year ?? "Undated" },
          {
            label: "Status",
            value: STATUS_NAME[figure.status] ?? figure.status,
          },
          { label: "Ratio", value: ratioText(figure) },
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

      <div className="rd-figure mt-[clamp(2.5rem,1rem+4vw,5rem)]">
        <Instrument
          sources={c.sources}
          figures={c.figures}
          focus={index}
          route="project"
          idPrefix="project"
          number={1}
        />
      </div>

      <Container className="mt-section grid gap-x-12 gap-y-14 lg:grid-cols-12 print:grid-cols-2 print:gap-x-8">
        <section aria-labelledby="story-heading" className="lg:col-span-6">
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
                sizes="(min-width: 64rem) 50vw, 100vw"
                className="h-auto w-full"
              />
            </div>
          ) : null}
          <RichText value={project.description} className="mt-6 text-lead" />
          {project.stack.length > 0 ? (
            <div className="mt-12">
              <h2 className="label">Made with</h2>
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
        </section>
        <aside
          aria-labelledby="plate-heading"
          className="print-keep lg:col-span-5 lg:col-start-8"
        >
          <h2 id="plate-heading" className="label">
            Plate {plateOf(index)}
          </h2>
          <figure className="mt-4">
            <div className="rd-sheet relative aspect-square">
              <FigureDrawing
                index={index}
                className="absolute inset-[7%] block size-[86%]"
              />
              <span aria-hidden className="rd-plate-number">
                Pl. {plateOf(index)}
              </span>
            </div>
            <figcaption className="mt-4 text-sm text-soft">
              <span className="caption text-ink italic">{project.name}</span>,{" "}
              {figure.table ? "three pendulums" : "two pendulums"},{" "}
              {endingOf(figure.status)}.{" "}
              <FigureNumbers figure={figure} className="mt-1" />
            </figcaption>
          </figure>
          <dl className="mt-8 grid grid-cols-2 gap-x-6 border-t border-line">
            {facts.map((fact) => (
              <div key={fact.term} className="border-b border-line py-2.5">
                <dt className="label">{fact.term}</dt>
                <dd className="mt-1 text-sm figures">{fact.value}</dd>
              </div>
            ))}
          </dl>
        </aside>
      </Container>

      <Container
        as="nav"
        aria-label="Neighbouring plates"
        data-print="hide"
        className="mt-section"
      >
        <div className="grid items-center gap-6 border-t border-line-strong pt-6 sm:grid-cols-3">
          {prev ? (
            <Neighbour figure={prev} label={`← Plate ${plateOf(index - 1)}`} />
          ) : (
            <span />
          )}
          <Link
            href="/projects"
            className={`${actionLinkClass} self-center sm:justify-self-center`}
          >
            Every plate
          </Link>
          {next ? (
            <Neighbour
              figure={next}
              label={`Plate ${plateOf(index + 1)} →`}
              end
            />
          ) : null}
        </div>
      </Container>
    </Page>
  );
}
