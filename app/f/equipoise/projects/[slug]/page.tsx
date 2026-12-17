import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { MobileFrame } from "@/flavors/equipoise/components/mobile/mobile-frame";
import { Specimen } from "@/flavors/equipoise/components/mobile/specimen";
import { Page } from "@/flavors/equipoise/components/site/page";
import { buttonClass } from "@/flavors/equipoise/components/ui/button";
import { Container } from "@/flavors/equipoise/components/ui/container";
import { actionLinkClass } from "@/flavors/equipoise/components/ui/link-class";
import { PageHeader } from "@/flavors/equipoise/components/ui/page-header";
import { RichText } from "@/flavors/equipoise/components/ui/rich-text";
import { collection, projectHref } from "@/flavors/equipoise/lib/collection";
import {
  PAINT_NAME,
  STATUS_NAME,
} from "@/flavors/equipoise/lib/mobile/elements";
import { figureOf } from "@/flavors/equipoise/lib/mobile/labels";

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

const FAMILY_NAME = {
  disc: "disc",
  leaf: "leaf",
  teardrop: "teardrop",
  kidney: "kidney",
  crescent: "crescent",
  fin: "fin",
};

/** One element, turned to face you: its wall label, its story and its neighbours. */
export default async function ProjectPage({ params }: Props) {
  const { slug } = await params;
  const result = await loadProjectPage(slug, orderProjectsForCatalog);
  if (!result) notFound();
  const { project, projects, index, previous: prev, next } = result;
  const c = collection(projects);
  const element = c.elements[index];
  if (!element) notFound();

  const links = [
    { label: "See it live", href: project.live },
    { label: "Source on GitHub", href: project.github },
  ].filter((link): link is { label: string; href: string } => !!link.href);

  return (
    <Page>
      <PageHeader
        part={`Element ${figureOf(index)} of ${c.elements.length}`}
        title={project.name}
        lede={project.tagline}
        meta={[
          { label: "Made", value: element.year ?? "Undated" },
          {
            label: "Status",
            value: (
              <span className="inline-flex items-center gap-2">
                <svg aria-hidden viewBox="0 0 12 12" className="size-3">
                  <circle
                    cx="6"
                    cy="6"
                    r="5.5"
                    className={`paint-${element.paint}`}
                  />
                </svg>
                {STATUS_NAME[element.status]}
              </span>
            ),
          },
          ...(project.stack.length > 0
            ? [
                {
                  label: "Stack",
                  value:
                    project.stack.slice(0, 3).join(", ") +
                    (project.stack.length > 3
                      ? ` and ${project.stack.length - 3} more`
                      : ""),
                },
              ]
            : []),
        ]}
        aside={
          <MobileFrame sources={c.sources} facing={index} route="project" />
        }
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

      <Container className="mt-section grid gap-x-12 gap-y-14 lg:grid-cols-12">
        <section aria-labelledby="story-heading" className="lg:col-span-7">
          <h2 id="story-heading" className="label">
            About the work
          </h2>
          {project.image ? (
            <div className="panel mt-5 p-[clamp(0.75rem,0.4rem+1.6vw,2rem)]">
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
            </div>
          ) : null}
          <RichText value={project.description} className="mt-6 text-lead" />
        </section>
        <aside
          aria-labelledby="label-heading"
          className="grid content-start gap-5 lg:col-span-4 lg:col-start-9"
        >
          <h2 id="label-heading" className="label">
            Wall label
          </h2>
          <div className="panel grid gap-5 p-5">
            <Specimen element={element} size={96} className="size-24" />
            <p className="text-sm leading-relaxed text-soft">
              <span className="font-semibold text-ink">{project.name}</span>,{" "}
              {element.year ?? "undated"}.{" "}
              <span className="caption">
                A {PAINT_NAME[element.paint]} {FAMILY_NAME[element.family]},{" "}
                {element.area.toFixed(2)} units of sheet
              </span>
              {element.span > 0
                ? `, grown over ${element.span} ${element.span === 1 ? "year" : "years"} in the collection.`
                : ", as cut: the newest size."}
            </p>
            {project.stack.length > 0 ? (
              <div>
                <p className="label">Made with</p>
                <ul className="mt-2 grid grid-cols-2 gap-x-5 border-t border-line">
                  {project.stack.map((item) => (
                    <li
                      key={item}
                      className="border-b border-line py-2 text-sm"
                    >
                      {item}
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
          </div>
        </aside>
      </Container>

      <Container
        as="nav"
        aria-label="Neighbouring elements"
        className="mt-section"
      >
        <div className="grid gap-4 border-t border-line-strong pt-5 sm:grid-cols-3">
          {prev ? (
            <Link
              href={projectHref(prev.slug)}
              className="group grid min-h-11 content-start gap-1"
            >
              <span className="label">← Element {figureOf(index - 1)}</span>
              <span className="text-lead font-semibold tracking-[-0.02em] fine:group-hover:text-red">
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
            The whole mobile
          </Link>
          {next ? (
            <Link
              href={projectHref(next.slug)}
              className="group grid min-h-11 content-start gap-1 sm:text-right"
            >
              <span className="label">Element {figureOf(index + 1)} →</span>
              <span className="text-lead font-semibold tracking-[-0.02em] fine:group-hover:text-red">
                {next.name}
              </span>
            </Link>
          ) : null}
        </div>
      </Container>
    </Page>
  );
}
