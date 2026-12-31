import type * as React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PlainImage } from "@/flavors/device/components/link-preview/plain-image";
import { PartAction } from "@/flavors/device/components/product/part-action";
import {
  LeaderProbe,
  ProductLeader,
} from "@/flavors/device/components/product/product-leader";
import { ProductPoster } from "@/flavors/device/components/product/product-poster";
import { Page } from "@/flavors/device/components/site/page";
import { buttonClass } from "@/flavors/device/components/ui/button";
import { RichText } from "@/flavors/device/components/ui/rich-text";
import { UnitProvider } from "@/flavors/device/components/unit/unit-provider";
import { UnitSlot } from "@/flavors/device/components/unit/unit-slot";
import { cdnSrcSet } from "@/flavors/device/lib/cdn-image";
import {
  noteLead,
  productFeatures,
  type Feature,
} from "@/flavors/device/lib/features";
import {
  designation,
  levelsFor,
  pad2,
  productionStates,
  programLabel,
  programsOf,
} from "@/flavors/device/lib/product";
import { anchorsFor } from "@/flavors/device/lib/scene/drawing";
import { posterPoses } from "@/flavors/device/lib/scene/poster-views";
import { cn, cssVars } from "@/flavors/device/lib/utils";

import { getSiteIdentity } from "@/lib/data";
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

/** A feature's block of text, on its side of the unit, with the part it describes. */
function Part({
  feature,
  n,
  home,
  heading,
  named = false,
  children,
}: {
  feature: Feature;
  n: number;
  /** The page's program, from 0, which the part's controls come back to. */
  home: number;
  heading: React.ReactNode;
  /** The heading is the part's own name: the label above gives only its number. */
  named?: boolean;
  children: React.ReactNode;
}) {
  return (
    <section
      id={feature.id}
      aria-labelledby={`${feature.id}-heading`}
      data-side={feature.side}
      style={cssVars({ "--row": String(n) })}
      className="product-part"
    >
      <div className="product-part-inner">
        <p data-part-label className="flex items-center gap-2.5 label">
          <span className="figure text-signal-ink">{pad2(n)}</span>
          <span aria-hidden className="product-part-tick" />
          {named ? null : feature.part}
        </p>
        {heading}
        {children}
        <PartAction view={feature.view} home={home} />
      </div>
    </section>
  );
}

/**
 * One program as a hardware product page. The unit stands in the middle on
 * a sticky stage and turns to each feature as its text is read: the
 * display for the program, the dial, keys and display for the notes, the
 * faders for its specifications, the logic board for its parts list, the
 * port for its links and the underside for its rating plate. The text
 * alternates sides; one leader runs from the part to it. With the scene off
 * the drawn unit stays in one pose and the page reads the same.
 */
export default async function ProjectPage({ params }: Props) {
  const { slug } = await params;
  const [result, site] = await Promise.all([
    loadProjectShowcase(slug, orderProjectsForCatalog),
    getSiteIdentity(),
  ]);
  if (!result) notFound();
  const {
    project,
    projects,
    index,
    previous: prev,
    next,
    sections,
    figures,
  } = result;
  const programs = programsOf(projects);
  const n = index + 1;
  const state = productionStates[project.status];
  const [yearLevel, stackLevel, stateLevel] = levelsFor(
    programs[index],
    programs
  );

  const links = [
    { label: "See it live", port: "Live", href: project.live },
    { label: "Source on GitHub", port: "Source", href: project.github },
  ].flatMap((link) => {
    const href = link.href ? safeHref(link.href) : undefined;
    return href ? [{ ...link, href }] : [];
  });

  const features = productFeatures({
    notes: sections.map((section) => section.id),
    connections: links.length > 0,
  });
  const byId = new Map(
    features.map((feature, i) => [feature.id, { feature, n: i + 1 }])
  );
  const part = (
    id: string,
    heading: React.ReactNode,
    children: React.ReactNode,
    named = false
  ) => {
    const entry = byId.get(id);
    if (!entry) return null;
    return (
      <Part
        key={id}
        feature={entry.feature}
        n={entry.n}
        home={index}
        heading={heading}
        named={named}
      >
        {children}
      </Part>
    );
  };
  const h2 = (id: string, text: React.ReactNode, long = false) => (
    <h2
      id={`${id}-heading`}
      className={cn(
        "mt-4 text-balance",
        long ? "text-h3 font-medium" : "text-h2 leading-tight"
      )}
    >
      {text}
    </h2>
  );

  const levels = [
    { name: "Year", level: yearLevel, value: String(project.year ?? "n/a") },
    {
      name: "Stack",
      level: stackLevel,
      value: `${pad2(project.stack.length)} parts`,
    },
    { name: "State", level: stateLevel, value: state.word },
  ];

  return (
    <Page>
      <UnitProvider programs={programs} selected={index}>
        <div className="mx-auto max-w-[96rem] px-gutter">
          <p className="flex items-center justify-between gap-4 border-b border-line-strong label">
            <Link
              href="/projects"
              className="inline-flex min-h-11 items-center gap-2 fine:hover:text-ink"
            >
              <span aria-hidden>←</span> Programs
            </Link>
            <span className="figure">
              {programLabel(n)} / {pad2(projects.length)}
            </span>
          </p>

          <div
            className="product"
            style={cssVars({ "--parts": String(features.length) })}
          >
            <div className="product-stage">
              <UnitSlot route="project" fill poster={<ProductPoster />}>
                <LeaderProbe />
              </UnitSlot>
            </div>
            <ProductLeader
              features={features}
              home={index}
              posterAnchors={{
                front: anchorsFor(posterPoses.front),
                board: anchorsFor(posterPoses.board),
                underside: anchorsFor(posterPoses.underside),
              }}
            />

            {part(
              "overview",
              <h1
                id="overview-heading"
                className="mt-4 text-[clamp(2.75rem,1.4rem+3.4vw,5rem)] leading-[0.92] tracking-[-0.05em] narrow"
              >
                {project.name}
              </h1>,
              <>
                <p className="mt-5 max-w-[30ch] text-lead text-soft">
                  {project.tagline}
                </p>
                {project.image ? (
                  <figure className="module mt-8 overflow-hidden rounded-[12px] p-1.5">
                    {/*
                      A plain image with the CDN's own widths: no image
                      runtime is shipped (the route is at its budget).
                    */}
                    <PlainImage
                      src={project.image.url}
                      {...cdnSrcSet(project.image.url)}
                      sizes="(min-width: 64rem) 25vw, 100vw"
                      alt={project.image.alt}
                      width={project.image.width}
                      height={project.image.height}
                      loading="lazy"
                      decoding="async"
                      className="h-auto w-full rounded-[8px]"
                      style={
                        project.image.blurDataUrl
                          ? {
                              backgroundImage: `url(${project.image.blurDataUrl})`,
                              backgroundSize: "cover",
                            }
                          : undefined
                      }
                    />
                  </figure>
                ) : null}
              </>
            )}

            {sections.map((section, i) => {
              // A note without a heading is headed by its own first
              // sentence, which its body then does not repeat; one that
              // opens too long for that is headed by the part of the unit
              // it is laid against ("Keys"), never by a bare number.
              const lead = section.heading ? null : noteLead(section.body);
              const body = lead ? lead.rest : section.body;
              const partName = byId.get(section.id)?.feature.part;
              const named = !section.heading && !lead && Boolean(partName);
              return part(
                section.id,
                h2(
                  section.id,
                  section.heading ?? lead?.heading ?? partName ?? "Note",
                  Boolean(lead)
                ),
                <>
                  {body.length > 0 ? (
                    <RichText
                      value={body}
                      className="mt-4 text-lead text-soft [&_p+p]:mt-4"
                    />
                  ) : null}
                  {i === sections.length - 1
                    ? figures.map((figure) => (
                        <figure
                          key={figure.id}
                          className="module mt-8 overflow-hidden rounded-[12px] p-1.5"
                        >
                          <PlainImage
                            src={figure.image.url}
                            {...cdnSrcSet(figure.image.url)}
                            sizes="(min-width: 64rem) 25vw, 100vw"
                            alt={figure.image.alt}
                            width={figure.image.width}
                            height={figure.image.height}
                            loading="lazy"
                            decoding="async"
                            className="h-auto w-full rounded-[8px]"
                          />
                          {figure.caption ? (
                            <figcaption className="px-2 pt-2 pb-1 text-sm text-soft">
                              {figure.caption}
                            </figcaption>
                          ) : null}
                        </figure>
                      ))
                    : null}
                </>,
                named
              );
            })}

            {part(
              "specifications",
              h2("specifications", "Specifications"),
              <>
                <p className="mt-3 text-soft">
                  The faders, set by the program: its year in the range, the
                  depth of its stack and its state.
                </p>
                <dl className="mt-6 grid gap-3">
                  {levels.map((level) => (
                    <div
                      key={level.name}
                      className="grid grid-cols-[4rem_minmax(0,1fr)_auto] items-center gap-3"
                    >
                      <dt className="label">{level.name}</dt>
                      <dd className="contents">
                        <span
                          aria-hidden
                          className="relative h-1.5 rounded-full bg-sunk"
                        >
                          <span
                            style={{
                              width: `${Math.round(level.level * 100)}%`,
                            }}
                            className="absolute inset-y-0 left-0 rounded-full bg-ink"
                          />
                        </span>
                        <span className="figure text-label-lg">
                          {level.value}
                        </span>
                      </dd>
                    </div>
                  ))}
                </dl>
              </>
            )}

            {part(
              "parts",
              h2("parts", "Parts list"),
              <ol className="mt-5 grid grid-cols-2 gap-1.5">
                {project.stack.map((item, i) => (
                  <li
                    key={item}
                    className="grid min-h-11 grid-cols-[1.75rem_minmax(0,1fr)] items-center rounded-[6px] bg-raise px-2.5 py-2 shadow-key"
                  >
                    <span className="figure text-[0.6875rem] text-faint">
                      U{i + 1}
                    </span>
                    <span className="truncate text-sm font-medium">{item}</span>
                  </li>
                ))}
              </ol>
            )}

            {part(
              "connections",
              h2("connections", "Connections"),
              <>
                <p className="mt-3 text-soft">
                  Where the program runs and where its source lives.
                </p>
                <ul className="mt-6 grid justify-items-start gap-2">
                  {links.map((link, i) => (
                    <li key={link.href}>
                      <a
                        href={link.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={cn(
                          buttonClass({ variant: i === 0 ? "ink" : "outline" }),
                          "print:hidden"
                        )}
                      >
                        {link.label} <span aria-hidden>↗</span>
                        <span className="sr-only"> (opens in a new tab)</span>
                      </a>
                      {/* On paper a button goes nowhere: its address instead. */}
                      <p className="hidden text-sm print:block">
                        <span className="label">{link.port}</span>{" "}
                        <span className="font-mono break-all">{link.href}</span>
                      </p>
                    </li>
                  ))}
                </ul>
              </>
            )}

            {part(
              "rating-plate",
              h2("rating-plate", "Rating plate"),
              <div className="mt-6 rounded-[10px] border border-line-strong p-4 font-mono text-[0.8125rem] leading-relaxed">
                <p className="flex items-center justify-between border-b border-line pb-2 tracking-[0.06em] uppercase">
                  <span>Model {designation(site.initials)}</span>
                  <span className="text-signal-ink">{programLabel(n)}</span>
                </p>
                <dl className="mt-2 grid grid-cols-[6rem_minmax(0,1fr)] gap-y-1">
                  <dt className="text-faint">Program</dt>
                  <dd>{project.name}</dd>
                  <dt className="text-faint">Preset</dt>
                  <dd>{project.featured ? "Yes, featured" : "No"}</dd>
                </dl>
              </div>
            )}
          </div>

          {/* On paper the pager goes nowhere: the sheet ends at the rating plate. */}
          <nav
            aria-label="Neighbouring programs"
            className="grid gap-4 border-t border-line-strong py-6 sm:grid-cols-3 print:hidden"
          >
            {prev ? (
              <Link
                href={`/projects/${prev.slug}`}
                className="group grid min-h-11 content-start gap-1"
              >
                <span className="label">Previous, {programLabel(n - 1)}</span>
                <span className="text-lead font-medium fine:group-hover:underline fine:group-hover:decoration-signal">
                  {prev.name}
                </span>
              </Link>
            ) : (
              <span />
            )}
            <Link
              href="/projects"
              className="inline-flex min-h-11 items-center self-center font-mono text-label-lg tracking-[0.06em] uppercase underline decoration-signal underline-offset-[0.3em] sm:justify-self-center"
            >
              Every program
            </Link>
            {next ? (
              <Link
                href={`/projects/${next.slug}`}
                className="group grid min-h-11 content-start gap-1 sm:text-right"
              >
                <span className="label">Next, {programLabel(n + 1)}</span>
                <span className="text-lead font-medium fine:group-hover:underline fine:group-hover:decoration-signal">
                  {next.name}
                </span>
              </Link>
            ) : null}
          </nav>
        </div>
      </UnitProvider>
    </Page>
  );
}
