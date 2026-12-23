import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { HungAlone } from "@/flavors/equipoise/components/mobile/hung-alone";
import { Specimen } from "@/flavors/equipoise/components/mobile/specimen";
import { Page } from "@/flavors/equipoise/components/site/page";
import { RichText } from "@/flavors/equipoise/components/ui/rich-text";
import { sentenceNaming } from "@/flavors/equipoise/lib/carried";
import { collection, projectHref } from "@/flavors/equipoise/lib/collection";
import { ALONE_ASPECT, aloneModel } from "@/flavors/equipoise/lib/mobile/alone";
import {
  PAINT_NAME,
  STATUS_NAME,
  type MobileElement,
} from "@/flavors/equipoise/lib/mobile/elements";
import { figureOf } from "@/flavors/equipoise/lib/mobile/labels";
import { drawing, tags } from "@/flavors/equipoise/lib/mobile/model";
import { toPlainText } from "@portabletext/toolkit";

import { orderProjectsForCatalog } from "@/lib/data/project-order";
import {
  loadProjectShowcase,
  projectMetadata,
  projectStaticParams,
} from "@/lib/data/project-page";
import { safeHref } from "@/lib/safe-href";
import { backTypes, forwardTypes } from "@/lib/showcase/view-transition";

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

const hostOf = (href: string) => {
  try {
    return new URL(href).host.replace(/^www\./, "");
  } catch {
    return href;
  }
};

/**
 * One element hung alone, with a weight for each tool it was made with,
 * beside its entry in the catalogue raisonné: number, title and date,
 * medium, dimensions, status, where it can be seen, then the notes (the
 * project's own text, in its parts).
 */
export default async function ProjectPage({ params }: Props) {
  const { slug } = await params;
  const result = await loadProjectShowcase(slug, orderProjectsForCatalog);
  if (!result) notFound();
  const { project, projects, index, previous: prev, next, sections } = result;
  const c = collection(projects);
  const element = c.elements[index];
  const source = c.sources[index];
  if (!element || !source) notFound();

  const tools = project.stack;
  const model = aloneModel(source, c.last, tools, ALONE_ASPECT);
  const placed = tags(model).filter((tag) => tag.element > 0);
  const plain = toPlainText(project.description);
  const lines = tools.map((tool) => sentenceNaming(plain, tool));

  const seen = [
    project.live
      ? { label: "Live", href: project.live, text: hostOf(project.live) }
      : null,
    project.github
      ? { label: "Source", href: project.github, text: "GitHub" }
      : null,
  ].filter((link) => link !== null);

  return (
    <Page>
      <article
        aria-labelledby="entry-title"
        className="eq-entry-page mx-auto grid max-w-[96rem] gap-x-14 gap-y-10 px-gutter pt-[clamp(1.5rem,1rem+2.5vw,3.5rem)] lg:grid-cols-12 lg:gap-y-10"
      >
        {/*
         * The entry's heading comes first, so a phone opens on the title;
         * from lg it sits beside the sheet, which spans both rows.
         */}
        <header className="min-w-0 lg:col-span-6 lg:col-start-7 lg:row-start-1">
          <p className="label">
            Cat. {figureOf(index)} · {c.elements.length} in the collection
          </p>
          <h1
            id="entry-title"
            className="mt-5 text-title [overflow-wrap:anywhere]"
          >
            {project.name}
          </h1>
          <p className="mt-3 caption text-h3">{element.year ?? "Undated"}</p>
          <p className="mt-6 max-w-[38ch] text-lead text-soft">
            {project.tagline}
          </p>
        </header>

        <div className="eq-entry-sheet min-w-0 lg:sticky lg:top-6 lg:col-span-5 lg:col-start-1 lg:row-span-2 lg:row-start-1 lg:self-start">
          <HungAlone
            source={{ ...source, year: element.year }}
            newest={c.last}
            tools={tools}
            lines={lines}
            picture={drawing(model)}
            placed={placed}
            aspect={ALONE_ASPECT}
            className="mx-auto max-w-[min(100%,calc((100svh-4rem)*0.8))]"
          />
        </div>

        <div className="eq-entry-body min-w-0 lg:col-span-6 lg:col-start-7 lg:row-start-2">
          <dl className="eq-entry">
            <dt>Medium</dt>
            <dd>
              <span className="inline-flex items-center gap-2.5">
                <Specimen element={element} size={20} className="size-5" />
                Painted sheet, {PAINT_NAME[element.paint]}{" "}
                {FAMILY_NAME[element.family]}; steel wire
              </span>
              {tools.length > 0 ? (
                <span className="mt-1 block text-soft">
                  Made with {tools.join(", ")}
                </span>
              ) : null}
            </dd>
            <dt>Dimensions</dt>
            <dd>
              {element.area.toFixed(2)} units of sheet
              <span className="text-soft">
                {element.span > 0
                  ? `, grown over ${element.span} ${element.span === 1 ? "year" : "years"} in the collection`
                  : ", as cut: the newest size"}
              </span>
            </dd>
            <dt>Status</dt>
            <dd>{STATUS_NAME[element.status]}</dd>
            {seen.length > 0 ? (
              <>
                <dt>Seen at</dt>
                <dd className="flex min-w-0 flex-wrap gap-x-6 gap-y-1">
                  {seen.map((link) => (
                    <a
                      key={link.href}
                      href={safeHref(link.href)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-11 max-w-full flex-wrap items-center gap-x-1.5 font-medium [overflow-wrap:anywhere] underline decoration-line-strong underline-offset-[0.3em] fine:hover:text-red fine:hover:decoration-red"
                    >
                      <span className="label text-soft">{link.label}</span>{" "}
                      {link.text} <span aria-hidden>↗</span>
                      <span className="sr-only"> (opens in a new tab)</span>
                    </a>
                  ))}
                </dd>
              </>
            ) : null}
          </dl>

          {project.image ? (
            <figure className="mt-12">
              <div className="panel p-[clamp(0.75rem,0.4rem+1.6vw,1.5rem)]">
                <Image
                  src={project.image.url}
                  alt={project.image.alt}
                  width={project.image.width}
                  height={project.image.height}
                  placeholder={project.image.blurDataUrl ? "blur" : "empty"}
                  {...(project.image.blurDataUrl !== undefined && {
                    blurDataURL: project.image.blurDataUrl,
                  })}
                  sizes="(min-width: 64rem) 45vw, 100vw"
                  className="h-auto w-full"
                />
              </div>
            </figure>
          ) : null}

          {sections.length > 0 ? (
            <section aria-labelledby="notes-heading" className="mt-14">
              <h2
                id="notes-heading"
                className="border-b border-line-strong pb-3 label"
              >
                Notes
              </h2>
              <ol className="eq-notes">
                {sections.map((section, n) => (
                  <li key={section.id} id={section.id} className="scroll-mt-8">
                    <span aria-hidden className="eq-note-n caption figures">
                      {n + 1}
                    </span>
                    <div className="min-w-0">
                      {section.heading ? (
                        <h3 className="mb-2 text-lead font-semibold">
                          {section.heading}
                        </h3>
                      ) : null}
                      <RichText value={section.body} className="text-lead" />
                    </div>
                  </li>
                ))}
              </ol>
            </section>
          ) : null}
        </div>
      </article>

      <nav
        aria-label="Neighbouring elements"
        data-print="hide"
        className="mx-auto mt-section max-w-[96rem] px-gutter"
      >
        <div className="eq-neighbours">
          {prev ? (
            <Link
              href={projectHref(prev.slug)}
              transitionTypes={backTypes()}
              className="eq-neighbour"
            >
              <NeighbourMark element={c.elements[index - 1]} />
              <span className="label">← Cat. {figureOf(index - 1)}</span>
              <span className="text-lead font-semibold tracking-[-0.02em]">
                {prev.name}
              </span>
            </Link>
          ) : (
            <span />
          )}
          <Link
            href="/projects"
            transitionTypes={backTypes()}
            className="eq-neighbour eq-neighbour-all"
          >
            <span className="label text-red">The whole mobile</span>
          </Link>
          {next ? (
            <Link
              href={projectHref(next.slug)}
              transitionTypes={forwardTypes()}
              className="eq-neighbour eq-neighbour-next"
            >
              <NeighbourMark element={c.elements[index + 1]} />
              <span className="label">Cat. {figureOf(index + 1)} →</span>
              <span className="text-lead font-semibold tracking-[-0.02em]">
                {next.name}
              </span>
            </Link>
          ) : (
            <span />
          )}
        </div>
      </nav>
    </Page>
  );
}

/** A neighbour's sheet on a short wire, as if hung from the rule above. */
function NeighbourMark({ element }: { element: MobileElement | undefined }) {
  if (!element) return null;
  return (
    <span aria-hidden className="eq-neighbour-mark">
      <span className="eq-neighbour-wire" />
      <Specimen element={element} size={36} className="size-9" />
    </span>
  );
}
