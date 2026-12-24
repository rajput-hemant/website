import * as React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Bench } from "@/flavors/lens/components/bench/bench";
import { LensDrawing } from "@/flavors/lens/components/bench/lens-drawing";
import { SpectrumFigure } from "@/flavors/lens/components/bench/spectrum";
import { Rail } from "@/flavors/lens/components/rail/rail";
import { Page } from "@/flavors/lens/components/site/page";
import { buttonClass } from "@/flavors/lens/components/ui/button";
import {
  abbe,
  addressOf,
  formName,
  kindNames,
  pad2,
  platesOf,
  type Plate,
} from "@/flavors/lens/lib/optics";
import { railElements } from "@/flavors/lens/lib/rail";
import { spectrumLines } from "@/flavors/lens/lib/spectrum";
import { projectView } from "@/flavors/lens/lib/views";

import { projectStatusLabels } from "@/lib/data/labels";
import { orderProjectsForCatalog } from "@/lib/data/project-order";
import {
  loadProjectShowcase,
  projectMetadata,
  projectStaticParams,
} from "@/lib/data/project-page";
import type { Figure } from "@/lib/data/types";
import { safeHref } from "@/lib/safe-href";
import { backTypes } from "@/lib/showcase/view-transition";

export const generateStaticParams = projectStaticParams;

export async function generateMetadata({
  params,
}: PageProps<"/f/lens/projects/[slug]">): Promise<Metadata> {
  return projectMetadata((await params).slug);
}

/**
 * One plate on the optical bench: its name and readouts, the plate under
 * the glass, then the rail, where the reader puts the project's parts in
 * the beam one or two at a time, and the plates either side of it.
 */
export default async function ProjectPage({
  params,
}: PageProps<"/f/lens/projects/[slug]">) {
  const { slug } = await params;
  const result = await loadProjectShowcase(slug, orderProjectsForCatalog);
  if (!result) notFound();
  const { project, index, previous, next, projects, sections } = result;
  const plates = platesOf(projects);
  const plate = plates[index];
  if (!plate) notFound();
  const of = plates.length;
  const figures: Figure[] = [
    ...(project.image ? [{ id: "image", image: project.image }] : []),
    ...result.figures,
  ];
  const elements = railElements(sections, {
    stack: project.stack.length,
    figures: figures.length,
  });

  const links = [
    { label: "See it live", href: project.live },
    { label: "Source on GitHub", href: project.github },
  ].filter((link): link is { label: string; href: string } => !!link.href);

  const readouts = [
    { label: "Glass", value: `${plate.glass.name}, ${plate.glass.family}` },
    {
      label: "Index, Abbe",
      value: `n ${plate.glass.nd.toFixed(3)}, V ${abbe(plate.glass).toFixed(1)}`,
    },
    {
      label: "Optic, cut",
      value: `${kindNames[plate.kind]}, ${formName(plate.form).toLowerCase()}`,
    },
    {
      label: "Year",
      value: project.year !== null ? String(project.year) : "Undated",
    },
  ];

  return (
    <Page>
      <header className="mx-auto grid max-w-[100rem] gap-x-12 gap-y-6 px-gutter pt-[clamp(2rem,1rem+4vw,5rem)] lg:grid-cols-[minmax(0,1fr)_auto] lg:items-end">
        <div className="min-w-0">
          <p className="micro">
            <span className="text-ink">
              Plate {pad2(plate.n)} / {pad2(of)}
            </span>{" "}
            · {projectStatusLabels[project.status]}
          </p>
          {/* A name like a domain may break after its dots, never mid-word. */}
          <h1 className="mt-4 -ml-[0.05em] text-display [overflow-wrap:break-word] hyphens-none">
            {project.name.split(".").map((part, i) => (
              <React.Fragment key={`${i}-${part}`}>
                {i > 0 ? (
                  <>
                    .<wbr />
                  </>
                ) : null}
                {part}
              </React.Fragment>
            ))}
          </h1>
          <p className="mt-5 max-w-[46ch] text-lead text-soft">
            {project.tagline}
          </p>
        </div>
        {links.length > 0 ? (
          <div className="flex flex-wrap gap-3 lg:justify-end lg:pb-2">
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
            {/* On paper a button has no address; print where each one goes. */}
            <ul className="hidden basis-full font-mono text-[0.875rem] leading-snug print:block">
              {links.map((link) => (
                <li key={link.href}>
                  {link.label}: {addressOf(link.href) ?? link.href}
                </li>
              ))}
            </ul>
          </div>
        ) : null}
      </header>

      {/* The specimen window: the plate under its own glass, full width. */}
      <div className="mx-auto mt-10 max-w-[100rem] px-gutter">
        <div className="relative -mx-gutter aspect-[8/5] sm:mx-0 sm:aspect-[21/9]">
          <Bench
            route="project"
            className="size-full sm:rounded-[6px] sm:shadow-[inset_0_0_0_1px_var(--color-line)]"
            plate={projectView(plate, of)}
          />
        </div>
        <dl className="grid grid-cols-2 gap-x-6 border-b border-line sm:grid-cols-4">
          {readouts.map((item) => (
            <div key={item.label} className="border-t border-line py-3">
              <dt className="micro">{item.label}</dt>
              <dd className="mt-1 figure text-sm">{item.value}</dd>
            </div>
          ))}
        </dl>
        <SpectrumFigure
          lines={spectrumLines(project.stack)}
          className="print-keep mt-8"
        />
      </div>

      <div className="mt-[clamp(3.5rem,2rem+4vw,6rem)] print:mt-0">
        <Rail elements={elements} stack={project.stack} figures={figures} />
      </div>

      <nav
        aria-label="Neighbouring plates"
        data-print="hide"
        className="mx-auto mt-section grid max-w-[100rem] gap-4 px-gutter sm:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] sm:items-center"
      >
        <Neighbour
          plate={previous ? plates[index - 1] : undefined}
          side="previous"
        />
        <Link
          href="/projects"
          transitionTypes={backTypes()}
          className="inline-flex min-h-11 items-center justify-center micro text-ink fine:hover:text-beam"
        >
          Back to the rack · {of} plates
        </Link>
        <Neighbour plate={next ? plates[index + 1] : undefined} side="next" />
      </nav>
    </Page>
  );
}

/** A neighbouring plate seen edge on, its lens and its name. */
function Neighbour({
  plate,
  side,
}: {
  plate: Plate | undefined;
  side: "previous" | "next";
}) {
  if (!plate) return <span />;
  return (
    <Link
      href={`/projects/${plate.slug}`}
      className={`neighbour group ${side === "next" ? "sm:text-right" : ""}`}
      data-side={side}
    >
      <LensDrawing
        form={plate.form}
        kind={plate.kind}
        className="neighbour-lens overflow-visible"
      />
      <span className="grid gap-1.5">
        <span className="micro">
          Plate {pad2(plate.n)}, {side}
        </span>
        <span className="text-h3 font-light transition-colors duration-(--duration-ui) fine:group-hover:text-beam">
          {plate.title}
        </span>
      </span>
    </Link>
  );
}
