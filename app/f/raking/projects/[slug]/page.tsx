import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { GardenPlate } from "@/flavors/raking/components/garden/garden-plate";
import { StoneGlyph } from "@/flavors/raking/components/garden/stone-glyph";
import { Page } from "@/flavors/raking/components/site/page";
import { buttonClass } from "@/flavors/raking/components/ui/button";
import { Container } from "@/flavors/raking/components/ui/container";
import { actionLinkClass } from "@/flavors/raking/components/ui/link-class";
import { PageHeader } from "@/flavors/raking/components/ui/page-header";
import { RichText } from "@/flavors/raking/components/ui/rich-text";
import {
  capital,
  collection,
  projectHref,
} from "@/flavors/raking/lib/collection";
import { figureOf } from "@/flavors/raking/lib/garden/model";
import {
  FORM_NAME,
  STATUS_NAME,
  withArticle,
} from "@/flavors/raking/lib/garden/stones";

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

/** One stone, ringed in the garden: its story, its tools and its neighbours. */
export default async function ProjectPage({ params }: Props) {
  const { slug } = await params;
  const result = await loadProjectPage(slug, orderProjectsForCatalog);
  if (!result) notFound();
  const { project, projects, index, previous: prev, next } = result;
  const c = collection(projects);
  const stone = c.stones[index];
  if (!stone) notFound();

  const links = [
    { label: "See it live", href: project.live },
    { label: "Source on GitHub", href: project.github },
  ].filter((link): link is { label: string; href: string } => !!link.href);

  return (
    <Page>
      <PageHeader
        part={`Stone ${figureOf(index)} of ${figureOf(c.stones.length - 1)}`}
        title={project.name}
        lede={project.tagline}
        meta={[
          { label: "Made", value: stone.year ?? "Undated" },
          {
            label: "Status",
            value: STATUS_NAME[stone.status] ?? stone.status,
          },
          { label: "Set as", value: capital(FORM_NAME[stone.form]) },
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

      <figure className="mx-auto mt-[clamp(2.5rem,1rem+4vw,5rem)] max-w-[110rem]">
        <GardenPlate
          sources={c.sources}
          focus={index}
          route="project"
          idPrefix="project"
        />
        <Container as="div" className="mt-5 text-sm text-soft">
          <figcaption className="max-w-[60ch]">
            <span className="text-ink">Stone {figureOf(index)}</span>, ringed in
            red where it lies among the others.
          </figcaption>
        </Container>
      </figure>

      <Container className="mt-section grid gap-x-12 gap-y-14 lg:grid-cols-12">
        <section aria-labelledby="story-heading" className="lg:col-span-7">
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
                sizes="(min-width: 64rem) 55vw, 100vw"
                className="h-auto w-full"
              />
            </div>
          ) : null}
          <RichText value={project.description} className="mt-6 text-lead" />
        </section>
        <aside
          aria-labelledby="stone-heading"
          className="grid content-start gap-6 lg:col-span-4 lg:col-start-9"
        >
          <h2 id="stone-heading" className="label">
            The stone
          </h2>
          <div className="grid grid-cols-[4rem_minmax(0,1fr)] items-center gap-5 border-t border-line pt-5">
            <StoneGlyph stone={stone} className="size-16" />
            <p className="text-sm text-soft">
              {capital(withArticle(FORM_NAME[stone.form]))},{" "}
              {stone.year ?? "undated"}.{" "}
              {project.stack.length > 0
                ? `Its size is read from the ${project.stack.length} ${project.stack.length === 1 ? "tool" : "tools"} below.`
                : "Set at the smallest size: no tools are named."}
            </p>
          </div>
          {project.stack.length > 0 ? (
            <div>
              <p className="label">Made with</p>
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
        </aside>
      </Container>

      <Container
        as="nav"
        aria-label="Neighbouring stones"
        className="mt-section"
      >
        <div className="grid gap-4 border-t border-line-strong pt-6 sm:grid-cols-3">
          {prev ? (
            <Link
              href={projectHref(prev.slug)}
              className="group grid min-h-11 content-start gap-1"
            >
              <span className="label">← Stone {figureOf(index - 1)}</span>
              <span className="text-h3 transition-colors duration-(--duration-ui) fine:group-hover:text-accent">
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
            The whole garden
          </Link>
          {next ? (
            <Link
              href={projectHref(next.slug)}
              className="group grid min-h-11 content-start gap-1 sm:text-right"
            >
              <span className="label">Stone {figureOf(index + 1)} →</span>
              <span className="text-h3 transition-colors duration-(--duration-ui) fine:group-hover:text-accent">
                {next.name}
              </span>
            </Link>
          ) : null}
        </div>
      </Container>
    </Page>
  );
}
