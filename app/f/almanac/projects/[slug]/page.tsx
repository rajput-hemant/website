import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { FigureGlyph } from "@/flavors/almanac/components/plate/figure-glyph";
import { Plate } from "@/flavors/almanac/components/plate/plate";
import { StateMark } from "@/flavors/almanac/components/plate/state-mark";
import { Page } from "@/flavors/almanac/components/site/page";
import { buttonClass } from "@/flavors/almanac/components/ui/button";
import { Container } from "@/flavors/almanac/components/ui/container";
import { actionLinkClass } from "@/flavors/almanac/components/ui/link-class";
import { PageHeader } from "@/flavors/almanac/components/ui/page-header";
import { RichText } from "@/flavors/almanac/components/ui/rich-text";
import { catalogue, stateOf } from "@/flavors/almanac/lib/almanac";
import {
  epoch,
  formatDec,
  formatMag,
  formatRa,
  generateSky,
} from "@/flavors/almanac/lib/sky";

import { getProjects } from "@/lib/data";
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

/** One figure, centred on its own plate: its stars as a table, its story, and its neighbours in right ascension. */
export default async function ProjectPage({ params }: Props) {
  const { slug } = await params;
  const result = await loadProjectPage(slug, orderProjectsForCatalog);
  if (!result) notFound();
  const { project, index, previous: prev, next } = result;
  const projects = await getProjects();
  const cat = catalogue(projects);
  const sky = generateSky(cat);
  const figure =
    sky.constellations.find((c) => c.slug === project.slug) ??
    sky.constellations[index];
  if (!figure) notFound();
  const state = stateOf(project.status);

  const links = [
    { label: "See it live", href: project.live },
    { label: "Source on GitHub", href: project.github },
  ].filter((link): link is { label: string; href: string } => !!link.href);

  return (
    <Page>
      <PageHeader
        href="/projects"
        kicker={`Catalogue · ${figure.designation} · ${figure.abbr}`}
        title={project.name}
        lede={project.tagline}
        meta={[
          {
            label: "Begun",
            value: figure.year !== null ? String(figure.year) : "Undated",
          },
          { label: "State", value: <StateMark status={project.status} /> },
          {
            label: "Place",
            value: (
              <span className="mono text-[0.8125rem]">
                α {formatRa(figure.ra)} · δ {formatDec(figure.dec)}
              </span>
            ),
          },
          {
            label: "Stars",
            value: `${figure.stars.length}, brightest m ${formatMag(figure.mag)}`,
          },
        ]}
        aside={
          <Plate
            projects={cat}
            route="project"
            slug={figure.slug}
            plate={`I.${index + 1}`}
            epoch={epoch(new Date())}
          />
        }
      >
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
      </PageHeader>

      <Container className="mt-section grid gap-x-14 gap-y-14 lg:grid-cols-12">
        <section
          aria-labelledby="account-heading"
          className="min-w-0 lg:col-span-7"
        >
          <h2 id="account-heading" className="rule-double caps">
            The account
          </h2>
          {project.image ? (
            <figure className="mt-5 border border-line-strong bg-raise p-[clamp(0.5rem,0.3rem+1vw,1.25rem)]">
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
          <RichText value={project.description} className="mt-6 text-lead" />
          <p className="mt-6 italic-serif text-soft">
            {state.word}: {state.note}.
          </p>
        </section>
        <section
          aria-labelledby="stars-heading"
          className="grid min-w-0 content-start gap-4 lg:col-span-5"
        >
          <h2 id="stars-heading" className="rule-double caps">
            Its stars, by brightness
          </h2>
          <div className="flex items-center gap-5">
            <FigureGlyph
              figure={figure}
              className="size-28 shrink-0 text-ink"
            />
            <p className="text-soft">
              One star per tool in the stack; alpha is the first and brightest.{" "}
              {figure.name} stands at {formatRa(figure.ra)} of right ascension.
            </p>
          </div>
          <table className="w-full border-collapse text-left figures">
            <caption className="sr-only">
              The stars of {project.name}: designation, tool, magnitude and
              place
            </caption>
            <thead>
              <tr className="border-b border-ink">
                <th scope="col" className="py-2 pr-3 caps font-normal">
                  Star
                </th>
                <th scope="col" className="py-2 pr-3 caps font-normal">
                  Tool
                </th>
                <th
                  scope="col"
                  className="py-2 pr-3 text-right caps font-normal"
                >
                  Mag.
                </th>
                <th
                  scope="col"
                  className="py-2 text-right caps font-normal max-sm:hidden"
                >
                  Place
                </th>
              </tr>
            </thead>
            <tbody>
              {figure.stars.map((star, i) => (
                <tr
                  key={`${star.bayer}-${i}`}
                  className="border-b border-line align-baseline"
                >
                  <td className="py-2 pr-3 whitespace-nowrap">
                    <span className="italic-serif text-[1.25rem] text-accent">
                      {star.bayer}
                    </span>{" "}
                    <span className="mono text-faint">{figure.abbr}</span>
                  </td>
                  <th
                    scope="row"
                    className="py-2 pr-3 text-left text-[1.1875rem] font-normal"
                  >
                    {star.name}
                  </th>
                  <td className="py-2 pr-3 text-right">
                    {formatMag(star.mag)}
                  </td>
                  <td className="py-2 text-right mono whitespace-nowrap text-faint max-sm:hidden">
                    {formatRa(star.ra)} {formatDec(star.dec)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      </Container>

      <Container
        as="nav"
        aria-label="Neighbouring figures"
        className="mt-section"
      >
        <div className="rule-double grid gap-4 sm:grid-cols-3">
          {prev ? (
            <Link
              href={`/projects/${encodeURIComponent(prev.slug)}`}
              className="group grid min-h-11 content-start gap-1"
            >
              <span className="caps">← Preceding in right ascension</span>
              <span className="text-lead fine:group-hover:underline fine:group-hover:decoration-accent">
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
            The whole catalogue
          </Link>
          {next ? (
            <Link
              href={`/projects/${encodeURIComponent(next.slug)}`}
              className="group grid min-h-11 content-start gap-1 sm:text-right"
            >
              <span className="caps">Following in right ascension →</span>
              <span className="text-lead fine:group-hover:underline fine:group-hover:decoration-accent">
                {next.name}
              </span>
            </Link>
          ) : null}
        </div>
      </Container>
    </Page>
  );
}
