import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { conditions } from "@/flavors/survey/components/projects/conditions";
import { SiteMonument } from "@/flavors/survey/components/projects/monument-glyph";
import { SitePlate } from "@/flavors/survey/components/projects/site-plate";
import {
  TraverseProfile,
  type Station,
} from "@/flavors/survey/components/projects/traverse-profile";
import { SheetHead } from "@/flavors/survey/components/sheet/sheet-head";
import { Page } from "@/flavors/survey/components/site/page";
import { Container } from "@/flavors/survey/components/ui/container";
import { RichText } from "@/flavors/survey/components/ui/rich-text";
import { surveyNeighbourOrder } from "@/flavors/survey/lib/gazetteer-order";
import { getRelief } from "@/flavors/survey/lib/sheet";
import {
  bearing,
  rolesCrossed,
  yearsApart,
} from "@/flavors/survey/lib/traverse";

import { getProjects } from "@/lib/data";
import { projectMetadata, projectStaticParams } from "@/lib/data/project-page";
import { projectFigures, projectSections } from "@/lib/data/sections";
import { EXTERNAL_REL, safeHref } from "@/lib/safe-href";
import { backTypes } from "@/lib/showcase/view-transition";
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
  return projectMetadata(slug);
}

const SYMBOL = {
  archived: "an antiquity",
  wip: "works under construction",
  active: "a trig pillar, filled",
  maintained: "a trig pillar",
};

/**
 * A site report, read as a traverse: the plate of the site on the relief,
 * then a walk of numbered stations (its position, the field notes part by
 * part, the instruments it was surveyed with, the access, the way on), with
 * the traverse strip pinned under the reading to show where you are on it.
 */
export default async function ProjectPage({ params }: ProjectPageProps) {
  const { slug } = await params;
  const [projects, relief] = await Promise.all([getProjects(), getRelief()]);
  const project = projects.find((item) => item.slug === slug);
  if (!project) notFound();

  const sections = projectSections(project);
  const figures = projectFigures(project);
  const site = relief.sites.find((s) => s.slug === slug);
  const order = surveyNeighbourOrder(projects, relief.sites);
  const index = order.findIndex((s) => s.slug === slug);
  const prev = index > 0 ? order[index - 1] : undefined;
  const next = index >= 0 ? order[index + 1] : undefined;
  const condition = conditions[project.status];
  const links = [
    { label: "Visit the site", href: project.live },
    { label: "Source on GitHub", href: project.github },
  ].filter((link): link is { label: string; href: string } => !!link.href);
  const crossed = site ? rolesCrossed(relief, site) : [];

  const stations: Station[] = [
    { id: "position", label: "Position" },
    ...sections.map((section, i) => ({
      id: section.id,
      label: section.heading ?? `Field notes, part ${i + 1}`,
    })),
    { id: "instruments", label: "Surveyed with" },
    ...(links.length ? [{ id: "access", label: "Access" }] : []),
    { id: "onward", label: "The way on" },
  ];
  const number = (id: string) =>
    String(stations.findIndex((s) => s.id === id) + 1).padStart(2, "0");
  const neighbour = (to: (typeof order)[number] | undefined) => {
    const there = to && relief.sites.find((s) => s.slug === to.slug);
    return there && site
      ? `${yearsApart(site, there)}, bearing ${String(bearing(site, there)).padStart(3, "0")}°`
      : null;
  };

  const stationClass =
    "grid gap-x-10 gap-y-3 border-b border-rule py-10 sm:grid-cols-[7rem_minmax(0,1fr)] scroll-mt-24 print:py-4";
  const margin = (id: string, note?: string) => (
    <p className="caps grid content-start gap-1 text-ink-faint">
      <span className="font-sans text-2xl leading-none font-semibold text-water tabular-nums">
        Stn {number(id)}
      </span>
      {note ? <span>{note}</span> : null}
    </p>
  );

  return (
    <Page>
      <DirectionalTransition forward="survey-forward" back="survey-back">
        <SheetHead
          current="/projects"
          place="Site report"
          title={project.name}
          lede={project.tagline}
          grid={site?.ref}
          facts={[
            {
              label: "Surveyed",
              value: project.year != null ? String(project.year) : "Not dated",
            },
            {
              label: "Condition",
              value: (
                <span className={condition.className}>{condition.label}</span>
              ),
            },
            { label: "Instruments", value: project.stack.length },
          ]}
        />

        <Container className="mt-8">
          {site ? (
            <SitePlate relief={relief} site={site} />
          ) : (
            <p className="border border-rule-strong p-8 font-serif text-lg text-ink-soft italic">
              Not yet placed on the sheet: this site has no year recorded.
            </p>
          )}
        </Container>

        <Container className="mt-section">
          <article aria-labelledby="notes-heading" data-traverse>
            <div className="flex flex-wrap items-baseline justify-between gap-4 border-b-[1.5px] border-rule-strong pb-3">
              <h2
                id="notes-heading"
                className="spaced text-h3 tracking-[0.2em]"
              >
                Traverse
              </h2>
              <p className="caps text-ink-faint">
                {stations.length} stations ·{" "}
                {site
                  ? crossed.length
                    ? `north through ${project.year}: over ${crossed.map((s) => s.company).join(", ")}`
                    : `north through ${project.year}: level ground, no roles yet`
                  : "unplaced"}
              </p>
            </div>

            <section
              id="position"
              aria-labelledby="position-h"
              className={stationClass}
            >
              {margin("position", site ? `Grid ${site.ref}` : undefined)}
              <div className="max-w-[60ch]">
                <h3 id="position-h" className="font-display text-lead">
                  Position
                </h3>
                <p className="mt-3 text-ink-soft">
                  {site
                    ? `Grid square ${site.ref}, in the column of ${site.year}, on the own-work lowland south of the boundary.`
                    : "East of the surveyed grid until its year is recorded."}
                </p>
                <div className="mt-6 flex items-center gap-5">
                  <SiteMonument status={project.status} />
                  <p className="text-sm text-ink-soft">
                    Marked on the sheet as {SYMBOL[project.status]}.
                  </p>
                </div>
              </div>
            </section>

            {sections.map((section, i) => (
              <section
                key={section.id}
                id={section.id}
                aria-label={section.heading ?? `Field notes, part ${i + 1}`}
                className={stationClass}
              >
                {margin(
                  section.id,
                  sections.length > 1
                    ? `Field notes, ${i + 1} of ${sections.length}`
                    : "Field notes"
                )}
                <div className="ruled max-w-[62ch]">
                  {section.heading ? (
                    <h3 className="font-display text-lead">
                      {section.heading}
                    </h3>
                  ) : null}
                  <RichText
                    value={section.body}
                    className="font-serif text-[1.1875rem] leading-[2rem]"
                  />
                  {i === 0
                    ? figures.map((figure) => (
                        <figure key={figure.id} className="mt-6">
                          <Image
                            src={figure.image.url}
                            alt={figure.image.alt}
                            width={figure.image.width}
                            height={figure.image.height}
                            className="h-auto w-full border border-rule"
                            sizes="(min-width: 64rem) 60vw, 100vw"
                          />
                          {figure.caption ? (
                            <figcaption className="caps mt-2 text-ink-faint">
                              {figure.caption}
                            </figcaption>
                          ) : null}
                        </figure>
                      ))
                    : null}
                </div>
              </section>
            ))}

            <section
              id="instruments"
              aria-labelledby="instruments-h"
              className={stationClass}
            >
              {margin("instruments", `${project.stack.length} in all`)}
              <div>
                <h3 id="instruments-h" className="font-display text-lead">
                  Surveyed with
                </h3>
                <ul className="mt-4 grid gap-x-8 sm:grid-cols-2 lg:grid-cols-3">
                  {project.stack.map((item, i) => (
                    <li
                      key={item}
                      className="flex items-baseline gap-3 border-b border-rule py-2"
                    >
                      <span className="caps text-ink-faint tabular-nums">
                        {String(i + 1).padStart(2, "0")}
                      </span>
                      {item}
                    </li>
                  ))}
                </ul>
              </div>
            </section>

            {links.length ? (
              <section
                id="access"
                aria-labelledby="access-h"
                className={stationClass}
              >
                {margin("access")}
                <div>
                  <h3 id="access-h" className="font-display text-lead">
                    Access
                  </h3>
                  <ul className="mt-4 flex flex-wrap gap-3">
                    {links.map((link) => (
                      <li key={link.href}>
                        <a
                          href={safeHref(link.href)}
                          target="_blank"
                          rel={EXTERNAL_REL}
                          className="press inline-flex min-h-11 items-center gap-2 border border-rule-strong px-4 font-medium transition-colors duration-150 fine:hover:bg-ink fine:hover:text-sheet"
                        >
                          {link.label}
                          <span aria-hidden>↗</span>
                          <span className="sr-only"> (opens in a new tab)</span>
                        </a>
                      </li>
                    ))}
                  </ul>
                </div>
              </section>
            ) : null}

            <section
              id="onward"
              data-print="hide"
              aria-labelledby="onward-h"
              className={stationClass}
            >
              {margin("onward")}
              <div>
                <h3 id="onward-h" className="font-display text-lead">
                  The way on
                </h3>
                <nav
                  aria-label="Neighbouring sites"
                  className="mt-4 grid gap-4 sm:grid-cols-2"
                >
                  {[
                    { to: prev, way: "West" },
                    { to: next, way: "East" },
                  ].map(({ to, way }) =>
                    to ? (
                      <Link
                        key={way}
                        href={`/projects/${to.slug}`}
                        data-scene-item={to.ref ? `site:${to.slug}` : undefined}
                        className="group grid min-h-11 content-start gap-1 border border-rule p-4 transition-colors duration-150 fine:hover:border-ink"
                      >
                        <span className="caps text-ink-faint">
                          {way}
                          {to.ref ? `, grid ${to.ref}` : ""}
                        </span>
                        <span className="font-display text-lead fine:group-hover:text-water">
                          {to.name}
                        </span>
                        {neighbour(to) ? (
                          <span className="font-serif text-sm text-ink-soft italic">
                            {neighbour(to)}
                          </span>
                        ) : null}
                      </Link>
                    ) : null
                  )}
                </nav>
                <Link
                  href="/projects"
                  transitionTypes={backTypes()}
                  className="mt-6 inline-flex min-h-11 items-center font-medium underline decoration-contour underline-offset-[0.35em]"
                >
                  Back to the atlas
                </Link>
              </div>
            </section>

            {site ? (
              <div
                data-print="hide"
                className="sticky bottom-0 z-10 -mx-gutter border-t border-rule-strong bg-sheet px-gutter pt-2 sm:mx-0 sm:px-0"
              >
                <TraverseProfile
                  relief={relief}
                  site={site}
                  stations={stations}
                />
                <div data-instrument="traverse" />
              </div>
            ) : null}
          </article>
        </Container>
      </DirectionalTransition>
    </Page>
  );
}
