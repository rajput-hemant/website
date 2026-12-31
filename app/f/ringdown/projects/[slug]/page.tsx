import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  FigureDefs,
  FigureDrawing,
} from "@/flavors/ringdown/components/harmonograph/figure-defs";
import { Instrument } from "@/flavors/ringdown/components/harmonograph/instrument";
import {
  Envelope,
  PenCard,
} from "@/flavors/ringdown/components/reader/envelope";
import { PenReader } from "@/flavors/ringdown/components/reader/pen-reader";
import { Page } from "@/flavors/ringdown/components/site/page";
import { PlainImage } from "@/flavors/ringdown/components/site/plain-image";
import { buttonClass } from "@/flavors/ringdown/components/ui/button";
import { RichText } from "@/flavors/ringdown/components/ui/rich-text";
import { cdnSrcSet } from "@/flavors/ringdown/lib/cdn-image";
import { collection, projectHref } from "@/flavors/ringdown/lib/collection";
import { figureItem } from "@/flavors/ringdown/lib/harmonograph/board";
import {
  sectionSwings,
  shares,
} from "@/flavors/ringdown/lib/harmonograph/envelope";
import {
  dampingText,
  endingOf,
  phaseText,
  plateOf,
  ratioText,
  roman,
  STATUS_NAME,
  trace,
  type Figure,
} from "@/flavors/ringdown/lib/harmonograph/figure";
import {
  arcProfile,
  figurePath,
} from "@/flavors/ringdown/lib/harmonograph/path";

import { orderProjectsForCatalog } from "@/lib/data/project-order";
import {
  loadProjectShowcase,
  projectMetadata,
  projectStaticParams,
} from "@/lib/data/project-page";
import { blockText } from "@/lib/data/sections";
import { safeHref } from "@/lib/safe-href";

type Props = { params: Promise<{ slug: string }> };

/** A link's host, for paper, where the link itself cannot be followed. */
function hostOf(href: string): string {
  try {
    return new URL(href).host.replace(/^www\./, "");
  } catch {
    return href;
  }
}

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

/**
 * One plate, read as the pen draws it: the reader's scroll is the pen's
 * time. The figure starts wide at the top of the story and has wound down
 * to rest by its end; the story's sections are marked on the decay
 * envelope under the instrument, and the pen lifts at the last line.
 */
export default async function ProjectPage({ params }: Props) {
  const { slug } = await params;
  const result = await loadProjectShowcase(slug, orderProjectsForCatalog);
  if (!result) notFound();
  const { project, projects, index, sections, figures: pictures } = result;
  const c = collection(projects);
  const figure = c.figures[index];
  if (!figure) notFound();
  const prev = c.figures[index - 1];
  const next = c.figures[index + 1];
  const count = c.figures.length;
  const line = trace(figure);
  const path = figurePath(line);
  const arc = arcProfile(line);

  const links = [
    { label: "See it live", href: project.live },
    { label: "Source on GitHub", href: project.github },
  ].filter((link): link is { label: string; href: string } => !!link.href);

  // Until the page is measured, each section's share of the pen's time is
  // estimated from its length (a heading and its margins count for a line
  // or two); PenReader corrects it by the sections' real heights.
  const estimate = shares(
    sections.map(
      (s) =>
        (s.heading ? 160 : 60) +
        s.body.reduce(
          (n, block) =>
            n + ("children" in block ? blockText(block).length + 40 : 200),
          0
        )
    )
  );
  const parts = sections.map((s, i) => {
    const { from, to } = sectionSwings(i, estimate, figure.swings);
    const swings = from === to ? `Swing ${from}` : `Swings ${from} to ${to}`;
    return { ...s, swings, label: s.heading ?? swings };
  });

  const facts: { term: string; value: string }[] = [
    { term: "Made", value: figure.year ? String(figure.year) : "Undated" },
    { term: "Status", value: STATUS_NAME[figure.status] ?? figure.status },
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
      <PenReader
        ids={parts.map((p) => p.id)}
        arc={arc}
        swings={figure.swings}
        className="rd-reader-grid"
      >
        <header className="rd-story-head">
          <p className="label">
            Plate {plateOf(index)} of {roman(count)} ·{" "}
            {figure.table ? "Three pendulums" : "Two pendulums"}
          </p>
          <h1 id="plate-title" className="rd-story-title">
            {project.name}
          </h1>
          {project.tagline ? (
            <p className="rd-story-lede">{project.tagline}</p>
          ) : null}
          {links.length > 0 ? (
            <ul className="rd-story-links">
              {links.map((link, i) => (
                <li key={link.href}>
                  <a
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
                  <span className="rd-print-url">{hostOf(link.href)}</span>
                </li>
              ))}
            </ul>
          ) : null}
          <p className="rd-story-how" data-print="hide">
            Read on and the pen draws the plate: the swing starts wide here and
            has died to rest by the time the pen lifts.
          </p>
        </header>

        <div className="rd-reader-stage">
          <div className="rd-reader-pin">
            <Instrument
              sources={c.sources}
              figures={c.figures}
              focus={index}
              route="project"
              idPrefix="project"
              number={1}
              shape="tall"
              hint={false}
              reveal={path}
              parts={false}
              className="rd-reader-instrument"
            />
            <Envelope
              figure={figure}
              sections={parts}
              parts={estimate}
              className="rd-reader-envelope max-lg:hidden"
            />
          </div>
        </div>

        <article
          data-story
          aria-labelledby="plate-title"
          className="rd-reader-story"
        >
          {/* On a phone: the plate drawn by the scroll and the swing, kept in view. */}
          <div className="rd-story-bar lg:hidden" data-print="hide">
            <PenCard
              d={path}
              label={plateOf(index)}
              className="w-16 shrink-0"
            />
            <Envelope
              figure={figure}
              sections={parts}
              parts={estimate}
              className="min-w-0 flex-1"
            />
          </div>

          {project.image ? (
            // A plain image with the CDN's own widths: no image runtime.
            <PlainImage
              src={project.image.url}
              {...cdnSrcSet(project.image.url)}
              sizes="(min-width: 64rem) 50vw, 100vw"
              alt={project.image.alt}
              width={project.image.width}
              height={project.image.height}
              loading="lazy"
              decoding="async"
              className="mt-12 h-auto w-full"
              style={
                project.image.blurDataUrl
                  ? {
                      backgroundImage: `url(${project.image.blurDataUrl})`,
                      backgroundSize: "cover",
                    }
                  : undefined
              }
            />
          ) : null}

          {parts.map((part, i) => (
            <section
              key={part.id}
              id={part.id}
              aria-labelledby={`${part.id}-heading`}
              className="rd-story-part"
            >
              <p aria-hidden className="rd-story-mark">
                <span className="rd-story-num">{i + 1}</span>
                <span className="label" data-swings={i}>
                  {part.swings}
                </span>
              </p>
              <h2
                id={`${part.id}-heading`}
                className={part.heading ? "rd-story-heading" : "sr-only"}
              >
                {part.label}
              </h2>
              <RichText value={part.body} className="rd-story-body" />
            </section>
          ))}

          {pictures.length > 0 ? (
            <div className="mt-14 grid gap-10">
              {pictures.map((p) => (
                <figure key={p.id}>
                  <PlainImage
                    src={p.image.url}
                    {...cdnSrcSet(p.image.url)}
                    sizes="(min-width: 64rem) 50vw, 100vw"
                    alt={p.image.alt}
                    width={p.image.width}
                    height={p.image.height}
                    loading="lazy"
                    decoding="async"
                    className="h-auto w-full"
                  />
                  {p.caption ? (
                    <figcaption className="mt-3 text-sm text-soft">
                      {p.caption}
                    </figcaption>
                  ) : null}
                </figure>
              ))}
            </div>
          ) : null}

          <section
            aria-labelledby="lift-heading"
            data-pen-lift
            className="rd-story-lift"
          >
            <h2 id="lift-heading" className="label">
              The pen lifts
            </h2>
            <p className="mt-3 caption text-lead text-soft">
              <span className="text-ink italic">{project.name}</span>,{" "}
              {figure.table ? "three pendulums" : "two pendulums"},{" "}
              {endingOf(figure.status)}.
            </p>
            <dl className="rd-story-facts">
              {facts.map((fact) => (
                <div key={fact.term}>
                  <dt className="label">{fact.term}</dt>
                  <dd className="figures">{fact.value}</dd>
                </div>
              ))}
            </dl>
            {project.stack.length > 0 ? (
              <>
                <h2 className="mt-10 label">Made with</h2>
                <ul className="rd-story-stack">
                  {project.stack.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </>
            ) : null}
          </section>
        </article>
      </PenReader>

      <nav
        aria-label="Neighbouring plates"
        data-print="hide"
        className="rd-neighbours"
      >
        {prev ? (
          <Neighbour figure={prev} label={`← Plate ${plateOf(index - 1)}`} />
        ) : (
          <span />
        )}
        <Link
          href="/projects"
          className="rd-neighbours-all self-center label sm:justify-self-center"
        >
          Every plate, on the plot
        </Link>
        {next ? (
          <Neighbour
            figure={next}
            label={`Plate ${plateOf(index + 1)} →`}
            end
          />
        ) : null}
      </nav>
    </Page>
  );
}
