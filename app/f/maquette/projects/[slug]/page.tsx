import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PieceDrawing } from "@/flavors/maquette/components/model/drawing";
import {
  LazyCutStrip,
  LazySectionCut,
} from "@/flavors/maquette/components/model/lazy-section-cut";
import { Page } from "@/flavors/maquette/components/site/page";
import { buttonClass } from "@/flavors/maquette/components/ui/button";
import { Container } from "@/flavors/maquette/components/ui/container";
import { actionLinkClass } from "@/flavors/maquette/components/ui/link-class";
import { RichText } from "@/flavors/maquette/components/ui/rich-text";
import {
  dimensions,
  encodeBoard,
  pieces,
  soloBoard,
} from "@/flavors/maquette/lib/model";

import { getProjects } from "@/lib/data";
import { orderProjectsForCatalog } from "@/lib/data/project-order";
import {
  loadProjectShowcase,
  projectMetadata,
  projectStaticParams,
} from "@/lib/data/project-page";
import { pad2 } from "@/lib/pad2";
import { EXTERNAL_REL, safeHref } from "@/lib/safe-href";
import { backTypes } from "@/lib/showcase/view-transition";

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

/** A URL without its scheme, for the printed sheet. */
const bare = (href: string) => href.replace(/^https?:\/\//, "");

/**
 * One piece in section: alone on a turntable, cut by a plane the reader
 * drags or reads deeper. Storeys are its years, bays its tools; each part
 * of its story moves the cut a bay further in.
 */
export default async function ProjectPage({ params }: Props) {
  const { slug } = await params;
  const [result, projects] = await Promise.all([
    loadProjectShowcase(slug, orderProjectsForCatalog),
    getProjects(),
  ]);
  if (!result) notFound();
  const { project, index, previous: prev, next, sections } = result;
  const n = index + 1;
  const all = pieces(orderProjectsForCatalog(projects), new Date());
  const piece = all.find((p) => p.project.slug === project.slug);
  if (!piece) notFound();
  const { finish } = piece;
  const first = project.year;
  const years = Array.from({ length: piece.storeys }, (_, k) =>
    first === null ? "Undated" : String(first + k)
  );

  const links = [
    { label: "See it live", href: project.live },
    { label: "Source on GitHub", href: project.github },
  ].filter((link): link is { label: string; href: string } => !!link.href);

  return (
    <Page>
      <Container className="pt-[clamp(1.5rem,0.75rem+2.5vw,3rem)]">
        <p className="caps">
          Room 01 · Piece {pad2(n)} of {all.length} · In section
        </p>
        <div className="mt-4 grid items-end gap-x-10 gap-y-6 lg:grid-cols-[minmax(0,1fr)_auto]">
          <div className="min-w-0">
            <h1 className="-ml-[0.04em] text-[clamp(2.75rem,1.6rem+4vw,5.5rem)] leading-[0.95] font-light tracking-[-0.035em] [overflow-wrap:anywhere]">
              {project.name}
            </h1>
            <p className="mt-3 max-w-[44ch] font-display text-lead tracking-[-0.005em]">
              {project.tagline}
            </p>
          </div>
          {links.length > 0 ? (
            <ul className="flex flex-wrap gap-3 lg:justify-end">
              {links.map((link, i) => (
                <li key={link.href}>
                  <a
                    href={safeHref(link.href)}
                    target="_blank"
                    rel={EXTERNAL_REL}
                    className={buttonClass({
                      variant: i === 0 ? "ink" : "outline",
                    })}
                  >
                    {link.label} <span aria-hidden>↗</span>
                    <span className="sr-only"> (opens in a new tab)</span>
                    <span className="hidden print:inline">
                      {" "}
                      {bare(link.href)}
                    </span>
                  </a>
                </li>
              ))}
            </ul>
          ) : null}
        </div>
        <dl className="mt-5 grid grid-cols-2 gap-x-6 gap-y-3 border-y border-line py-3 sm:grid-cols-4">
          <div>
            <dt className="caps">First commit</dt>
            <dd className="mt-1 text-sm">
              {first !== null ? String(first) : "Undated"}
            </dd>
          </div>
          <div>
            <dt className="caps">State</dt>
            <dd className="mt-1 text-sm">{finish.meaning}</dd>
          </div>
          <div>
            <dt className="caps">Cut from</dt>
            <dd className="mt-1 text-sm">{finish.word}</dd>
          </div>
          <div>
            <dt className="caps">Size</dt>
            <dd className="mt-1 text-sm">{dimensions(piece)}</dd>
          </div>
        </dl>
      </Container>

      <Container className="mt-6 grid gap-x-12 gap-y-12 lg:grid-cols-12">
        <div
          data-print="hide"
          className="self-start lg:sticky lg:top-4 lg:col-span-7"
        >
          <LazySectionCut
            board={encodeBoard(soloBoard(piece))}
            name={project.name}
            years={years}
            tools={project.stack}
            cols={piece.cols}
            rows={piece.rows}
            sectionIds={sections.map((section) => section.id)}
          />
        </div>

        <div className="min-w-0 lg:col-span-5">
          <div className="relative">
            <LazyCutStrip
              cols={piece.cols}
              rows={piece.rows}
              storeys={piece.storeys}
              tools={project.stack}
              className="sticky top-0 z-20 -mx-gutter mb-4 px-gutter lg:hidden print:hidden"
            />
            <h2 className="caps">The story, cut by cut</h2>
            <ol className="mt-4 grid gap-12">
              {sections.map((section, k) => (
                <li
                  key={section.id}
                  id={section.id}
                  className="scroll-mt-24 border-t border-line-strong pt-4"
                >
                  <p className="num" aria-hidden>
                    Cut {pad2(k + 1)} of {pad2(sections.length)}
                  </p>
                  {section.heading ? (
                    <h3 className="mt-3 font-display text-[clamp(1.375rem,1.1rem+0.8vw,1.75rem)] leading-tight tracking-[-0.01em]">
                      {section.heading}
                    </h3>
                  ) : null}
                  <RichText
                    value={section.body}
                    className="mt-3 text-lg leading-relaxed"
                  />
                </li>
              ))}
            </ol>
          </div>

          <section aria-labelledby="bays-heading" className="mt-16">
            <h2 id="bays-heading" className="caps">
              The bays, {project.stack.length}{" "}
              {project.stack.length === 1 ? "tool" : "tools"}
            </h2>
            <ol className="mt-4 grid border-t border-line-strong sm:grid-cols-2">
              {project.stack.map((item, i) => (
                <li
                  key={item}
                  className="grid grid-cols-[2.25rem_minmax(0,1fr)] items-baseline gap-x-1 border-b border-line py-2.5 pr-3"
                >
                  <span className="num">{pad2(i + 1)}</span>
                  <span className="font-display">{item}</span>
                </li>
              ))}
            </ol>
          </section>

          <section
            aria-labelledby="print-heading"
            className="mt-16 print:hidden"
          >
            <h2 id="print-heading" className="caps">
              Elevation and plan
            </h2>
            <div className="vitrine mt-4 p-[clamp(0.5rem,0.3rem+1vw,1.25rem)]">
              <PieceDrawing piece={{ ...piece, name: project.name }} />
            </div>
          </section>

          {project.image ? (
            <figure className="mt-12">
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
                className="h-auto w-full rounded-[2px] shadow-vitrine"
              />
              <figcaption className="mt-2 num">The built work</figcaption>
            </figure>
          ) : null}
        </div>
      </Container>

      <Container
        as="nav"
        aria-label="Other pieces"
        data-print="hide"
        className="mt-section"
      >
        <div className="grid gap-4 border-t border-line pt-5 sm:grid-cols-3">
          {prev ? (
            <Link
              href={`/projects/${prev.slug}`}
              className="group grid min-h-11 content-start gap-1"
            >
              <span className="num">← Piece {pad2(n - 1)}</span>
              <span className="font-display text-lead transition-colors duration-(--duration-ui) fine:group-hover:text-cut">
                {prev.name}
              </span>
            </Link>
          ) : (
            <span className="max-sm:hidden" />
          )}
          <Link
            href="/projects"
            transitionTypes={backTypes()}
            className={`${actionLinkClass} self-center sm:justify-self-center`}
          >
            Back to the site model
          </Link>
          {next ? (
            <Link
              href={`/projects/${next.slug}`}
              className="group grid min-h-11 content-start gap-1 sm:text-right"
            >
              <span className="num">Piece {pad2(n + 1)} →</span>
              <span className="font-display text-lead transition-colors duration-(--duration-ui) fine:group-hover:text-cut">
                {next.name}
              </span>
            </Link>
          ) : null}
        </div>
      </Container>
    </Page>
  );
}
