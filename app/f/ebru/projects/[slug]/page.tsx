import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BathStage } from "@/flavors/ebru/components/book/bath";
import { TippedSheet } from "@/flavors/ebru/components/book/plates";
import { SheetCanvas } from "@/flavors/ebru/components/book/sheet-canvas";
import { Swatches } from "@/flavors/ebru/components/book/swatches";
import { SheetLift } from "@/flavors/ebru/components/lift/sheet-lift";
import {
  LazyPullBench,
  LazyRecipeHand,
} from "@/flavors/ebru/components/recipe/lazy-recipe";
import { Page } from "@/flavors/ebru/components/site/page";
import { buttonClass } from "@/flavors/ebru/components/ui/button";
import { RichText } from "@/flavors/ebru/components/ui/rich-text";
import { collection, type Plate } from "@/flavors/ebru/lib/collection";
import { encodePull } from "@/flavors/ebru/lib/marbling/board";
import { previewOf } from "@/flavors/ebru/lib/marbling/preview";
import { SQUARE } from "@/flavors/ebru/lib/marbling/raster";
import { recipeOf } from "@/flavors/ebru/lib/marbling/recipe";
import {
  FAMILIES,
  noteOf,
  patternName,
  sampleNo,
  STATUS_NAME,
} from "@/flavors/ebru/lib/marbling/sheet";

import { orderProjectsForCatalog } from "@/lib/data/project-order";
import {
  loadProjectShowcase,
  projectMetadata,
  projectStaticParams,
} from "@/lib/data/project-page";
import type { ProjectSection } from "@/lib/data/types";
import { safeHref } from "@/lib/safe-href";
import { backTypes, transitionName } from "@/lib/showcase/view-transition";
import { SharedTransition } from "@/components/semantic/showcase/view-transition";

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

/** A neighbouring sample: its sheet small, its number and its name. */
function Neighbour({
  plate,
  label,
  end,
}: {
  plate: Plate;
  label: string;
  end?: boolean;
}) {
  const { sheet } = plate;
  return (
    <Link
      href={plate.href}
      className={`eb-plate-link group grid min-h-11 grid-cols-[4.5rem_minmax(0,1fr)] items-center gap-4 ${end ? "sm:grid-cols-[minmax(0,1fr)_4.5rem] sm:text-right" : ""}`}
    >
      <TippedSheet
        plate={plate}
        ticket={false}
        className={end ? "sm:order-2" : undefined}
      />
      <span className="grid gap-1">
        <span className="label">{label}</span>
        <span className="eb-plate-name text-h3">
          {sheet.name || "Untitled"}
        </span>
      </span>
    </Link>
  );
}

/**
 * The project's story laid against the recipe: one part of its text to
 * each step that changes the bath (ground, colours, comb), and whatever
 * is left to the pull. Never more text than the project has.
 */
function storyFor(sections: readonly ProjectSection[], steps: number) {
  const parts: ProjectSection[][] = Array.from({ length: steps }, () => []);
  sections.forEach((section, i) => {
    const at = Math.min(i + 1, steps - 1);
    parts[at]?.push(section);
  });
  return parts;
}

/**
 * One sample, made in front of the reader. The bath is held beside the
 * recipe (above it on a phone); each step of the recipe applies itself to
 * the bath as it is read (skim, ground, colours, comb), with that part of
 * the project's story and a test tile of the sheet so far, and the last
 * step pulls the sheet, the reader's own version if they took the tools.
 */
export default async function ProjectPage({ params }: Props) {
  const { slug } = await params;
  const result = await loadProjectShowcase(slug, orderProjectsForCatalog);
  if (!result) notFound();
  const { project, projects, index, sections } = result;
  const c = collection(projects);
  const plate = c.plates[index];
  const source = c.sources[index];
  if (!plate || !source) notFound();
  const { sheet } = plate;
  const prev = c.plates[index - 1];
  const next = c.plates[index + 1];
  const count = c.sheets.length;
  const recipe = recipeOf(sheet);
  const story = storyFor(sections, recipe.length);
  const ids = ["recipe-intro", ...recipe.map((step) => `step-${step.kind}`)];
  const limits = [-1, ...recipe.map((step) => step.upTo)];
  const titles = ["The sheet", ...recipe.map((step) => step.title)];

  const links = [
    { label: "See it live", href: project.live },
    { label: "Source on GitHub", href: project.github },
  ].filter((link): link is { label: string; href: string } => !!link.href);

  const facts: { term: string; value: string }[] = [
    { term: "Made", value: sheet.year ? String(sheet.year) : "Undated" },
    { term: "Status", value: STATUS_NAME[sheet.status] ?? sheet.status },
    { term: "Pattern", value: patternName(sheet) },
    { term: "Paper", value: sheet.paper.name },
    { term: "Drops", value: String(sheet.drops) },
    {
      term: "Tines",
      value: sheet.pitch === null ? "None" : `${sheet.pitch} mm`,
    },
  ];

  return (
    <Page>
      <div className="eb-recipe eb-bath">
        <div className="eb-recipe-bath">
          <SharedTransition
            name={transitionName("sheet", sheet.slug)}
            share="eb-lay"
          >
            <div className="eb-recipe-stage">
              <BathStage
                sources={c.sources}
                plates={c.plates}
                focus={index}
                route="project"
                shape="recipe"
              />
            </div>
          </SharedTransition>
          <div className="eb-recipe-caption grid gap-1 text-sm">
            <p className="label">
              Fig. 1. The bath, No. {sampleNo(index)}:{" "}
              <span className="normal-case italic">{patternName(sheet)}</span>
            </p>
            <LazyRecipeHand ids={ids} limits={limits} titles={titles} />
          </div>
        </div>

        <div className="eb-recipe-text">
          <header id="recipe-intro" className="eb-recipe-intro">
            <p className="label">
              <Link
                href="/projects"
                transitionTypes={backTypes()}
                className="underline decoration-line-strong underline-offset-[0.3em] fine:hover:text-ink"
              >
                The samples
              </Link>{" "}
              · Sample {sampleNo(index)} of {sampleNo(count - 1)}
            </p>
            <h1 className="mt-5 text-title [overflow-wrap:anywhere]">
              {project.name}
            </h1>
            {project.tagline ? (
              <p className="mt-5 max-w-[34ch] text-lead text-soft">
                {project.tagline}
              </p>
            ) : null}
            {links.length > 0 ? (
              <div data-print="hide" className="mt-7 flex flex-wrap gap-3">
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
                sizes="(min-width: 64rem) 40vw, 100vw"
                className="mt-10 h-auto w-full"
              />
            ) : null}
            <section aria-labelledby="note-heading" className="eb-card mt-10">
              <h2 id="note-heading" className="label">
                The marbler&rsquo;s card
              </h2>
              <p className="mt-2 caption text-lead">
                <span className="italic">{patternName(sheet)}</span> on{" "}
                {sheet.paper.name.toLowerCase()}
              </p>
              <p className="mt-1 text-sm text-soft">
                {FAMILIES[sheet.family].gloss} {noteOf(sheet)}
              </p>
              <dl className="mt-4 grid grid-cols-2 gap-x-6 sm:grid-cols-3">
                {facts.map((fact) => (
                  <div key={fact.term} className="border-t border-line py-2">
                    <dt className="label">{fact.term}</dt>
                    <dd className="mt-0.5 text-sm figures">{fact.value}</dd>
                  </div>
                ))}
              </dl>
              <Swatches sheet={sheet} named className="mt-4" />
            </section>
            <p className="mt-10 label" data-print="hide">
              The recipe follows. Read on and each step is done in the bath.
            </p>
          </header>

          <ol aria-label="The recipe" className="eb-steps">
            {recipe.map((step, i) => {
              const parts = story[i] ?? [];
              const last = step.kind === "pull";
              const tile = last ? null : (
                <figure className="eb-step-tile" aria-hidden>
                  <span className="eb-mount eb-test-tile">
                    <SheetCanvas
                      pull={encodePull({
                        source,
                        index,
                        latest: c.latest,
                        upTo: step.upTo,
                      })}
                      crop="square"
                      preview={previewOf(
                        { ...sheet, ops: sheet.ops.slice(0, step.upTo) },
                        SQUARE,
                        12,
                        12
                      )}
                      className="eb-tipped absolute inset-[7%]"
                    />
                  </span>
                  <figcaption className="mt-2 label">
                    Test pull, step {i + 1}
                  </figcaption>
                </figure>
              );
              return (
                <li
                  key={step.kind}
                  id={`step-${step.kind}`}
                  className="eb-step"
                  data-quiet={parts.length === 0 && !last ? "" : undefined}
                >
                  <div className="eb-step-head">
                    <span aria-hidden className="eb-step-no">
                      {i + 1}
                    </span>
                    <div>
                      <h2 className="text-h2">{step.title}</h2>
                      <p className="mt-1 caption text-soft italic">
                        {step.line}
                      </p>
                    </div>
                  </div>
                  <div className="eb-step-body">
                    {tile}
                    {parts.length > 0 ? (
                      <div className="eb-step-story">
                        {parts.map((part) => (
                          <div
                            key={part.id}
                            id={part.id}
                            className="[&+&]:mt-6"
                          >
                            {part.heading ? (
                              <h3 className="text-h3">{part.heading}</h3>
                            ) : null}
                            <RichText
                              value={part.body}
                              className={part.heading ? "mt-3" : undefined}
                            />
                          </div>
                        ))}
                      </div>
                    ) : null}
                  </div>
                  {last ? (
                    <>
                      {project.stack.length > 0 ? (
                        <div className="mt-8">
                          <h3 className="label">Made with</h3>
                          <ul className="mt-2 flex flex-wrap gap-x-5 gap-y-1 border-t border-line pt-3">
                            {project.stack.map((item) => (
                              <li key={item}>{item}</li>
                            ))}
                          </ul>
                        </div>
                      ) : null}
                      <figure className="print-keep mt-10">
                        <SheetLift plate={plate} id={`lift-${sheet.slug}`} />
                        <figcaption className="mt-3 text-sm text-soft">
                          The sheet lifted off the size, No. {sampleNo(index)},
                          as the book keeps it.
                        </figcaption>
                      </figure>
                      <div className="mt-8" data-print="hide">
                        <LazyPullBench
                          name={project.name}
                          file={`ebru-${sheet.slug}.png`}
                          figure={`lift-${sheet.slug}`}
                        />
                      </div>
                    </>
                  ) : null}
                </li>
              );
            })}
          </ol>
        </div>
      </div>

      <nav
        aria-label="Neighbouring samples"
        data-print="hide"
        className="eb-figure mt-section"
      >
        <div className="grid items-center gap-6 border-t border-line-strong pt-6 sm:grid-cols-3">
          {prev ? (
            <Neighbour plate={prev} label={`← No. ${sampleNo(index - 1)}`} />
          ) : (
            <span />
          )}
          <Link
            href="/projects"
            transitionTypes={backTypes()}
            className="inline-flex min-h-11 items-center self-center label text-accent underline underline-offset-[0.4em] sm:justify-self-center"
          >
            Back to the fan
          </Link>
          {next ? (
            <Neighbour
              plate={next}
              label={`No. ${sampleNo(index + 1)} →`}
              end
            />
          ) : null}
        </div>
      </nav>
    </Page>
  );
}
