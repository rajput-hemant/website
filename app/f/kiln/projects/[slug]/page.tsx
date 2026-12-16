import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Caption } from "@/flavors/kiln/components/catalogue/caption";
import { Recipe } from "@/flavors/kiln/components/catalogue/recipe";
import { Shelf } from "@/flavors/kiln/components/catalogue/shelf";
import { ThrowAgain } from "@/flavors/kiln/components/catalogue/throw-again";
import { Page } from "@/flavors/kiln/components/site/page";
import { buttonClass } from "@/flavors/kiln/components/ui/button";
import { Container } from "@/flavors/kiln/components/ui/container";
import { RichText } from "@/flavors/kiln/components/ui/rich-text";
import { Stage } from "@/flavors/kiln/components/vessel/stage";
import { catalogue, catalogueNo, thrown } from "@/flavors/kiln/lib/catalogue";

import { orderProjectsForCatalog } from "@/lib/data/project-order";
import {
  loadProjectPage,
  projectMetadata,
  projectStaticParams,
} from "@/lib/data/project-page";
import { EXTERNAL_REL, safeHref } from "@/lib/safe-href";

type Props = { params: Promise<{ slug: string }> };

export const generateStaticParams = projectStaticParams;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return projectMetadata((await params).slug);
}

/**
 * One piece, as its catalogue entry: the pot on the stage beside its
 * caption, then the maker's notes, the glaze recipe (the stack), the
 * firing record, a studio photograph when there is one, and the shelf.
 */
export default async function ProjectPage({ params }: Props) {
  const { slug } = await params;
  const result = await loadProjectPage(slug, orderProjectsForCatalog);
  if (!result) notFound();
  const { project, projects, index } = result;
  const pieces = catalogue(projects, new Date().getFullYear());
  const piece = pieces[index];
  if (!piece) notFound();
  const prev = pieces[index - 1];
  const next = pieces[index + 1];

  const links = [
    { label: "See it live", href: project.live },
    { label: "Source on GitHub", href: project.github },
  ].filter((link): link is { label: string; href: string } => !!link.href);

  const record = [
    { label: "Form", value: piece.form },
    { label: "Clay body", value: piece.clay },
    { label: "Glaze", value: `${piece.glaze}, ${piece.glazeNote}` },
    {
      label: "Firing",
      value: `${piece.cone}, ${piece.atmosphere.toLowerCase()}`,
    },
    { label: "State", value: `${piece.state}. ${piece.firing}.` },
    {
      label: "On the wheel",
      value: `${thrown(piece)}, ${piece.seasons} ${piece.seasons === 1 ? "season" : "seasons"}`,
    },
  ];

  return (
    <Page>
      <Container className="grid gap-x-14 gap-y-10 pt-[clamp(2rem,1rem+3vw,4rem)] lg:grid-cols-12">
        <div className="lg:col-span-6 xl:col-span-7">
          <div className="lg:sticky lg:top-6">
            <Stage
              board={piece.board}
              route="project"
              className="mx-auto w-full max-w-[min(100%,calc((100svh-6rem)*0.8))]"
            />
          </div>
        </div>
        <div className="min-w-0 lg:col-span-6 lg:pt-6 xl:col-span-5">
          <p className="label">
            Kiln Book <span aria-hidden>·</span> {catalogueNo(piece.n)} of{" "}
            {pieces.length}
          </p>
          <h1 className="mt-5 -ml-[0.04em] text-title [overflow-wrap:anywhere]">
            {project.name}
          </h1>
          <p className="mt-5 max-w-[36ch] text-lead text-soft">
            {project.tagline}
          </p>
          <div className="mt-8 border-t border-line-strong pt-5">
            <Caption piece={piece} named={false} />
            <ThrowAgain className="mt-3" />
          </div>
          {links.length > 0 ? (
            <div className="mt-8 flex flex-wrap gap-3">
              {links.map((link, i) => (
                <a
                  key={link.href}
                  href={safeHref(link.href)}
                  target="_blank"
                  rel={EXTERNAL_REL}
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

          <section aria-labelledby="notes-heading" className="mt-14">
            <h2 id="notes-heading" className="label">
              Maker&apos;s notes
            </h2>
            <RichText value={project.description} className="mt-4 text-lead" />
          </section>

          <section aria-labelledby="recipe-heading" className="mt-14">
            <h2 id="recipe-heading" className="label">
              Glaze recipe <span aria-hidden>·</span> the stack, in parts
            </h2>
            <Recipe lines={piece.recipe} id="recipe-heading" className="mt-4" />
          </section>

          <section aria-labelledby="record-heading" className="mt-14">
            <h2 id="record-heading" className="label">
              Firing record
            </h2>
            <dl className="mt-4 grid border-t border-line-strong">
              {record.map((row) => (
                <div
                  key={row.label}
                  className="grid grid-cols-[7.5rem_minmax(0,1fr)] gap-4 border-b border-line py-3"
                >
                  <dt className="pt-0.5 label">{row.label}</dt>
                  <dd>{row.value}</dd>
                </div>
              ))}
            </dl>
          </section>
        </div>
      </Container>

      {project.image ? (
        <Container
          as="section"
          aria-labelledby="photo-heading"
          className="mt-section"
        >
          <h2 id="photo-heading" className="label">
            Studio photograph
          </h2>
          <figure className="tile mt-4 p-[clamp(0.75rem,0.4rem+1.6vw,2rem)]">
            <Image
              src={project.image.url}
              alt={project.image.alt}
              width={project.image.width}
              height={project.image.height}
              placeholder={project.image.blurDataUrl ? "blur" : "empty"}
              {...(project.image.blurDataUrl !== undefined && {
                blurDataURL: project.image.blurDataUrl,
              })}
              sizes="(min-width: 96rem) 90rem, 100vw"
              className="h-auto w-full"
            />
            <figcaption className="mt-3 label">
              {catalogueNo(piece.n)}, {project.name}, in use
            </figcaption>
          </figure>
        </Container>
      ) : null}

      <Container
        as="nav"
        aria-label="Neighbouring pieces"
        className="mt-section"
      >
        <div className="grid gap-4 border-t border-line-strong pt-5 sm:grid-cols-3">
          {prev ? (
            <Link
              href={`/projects/${prev.slug}`}
              className="group grid min-h-11 content-start gap-1"
            >
              <span className="label">← {catalogueNo(prev.n)}</span>
              <span className="font-display text-[1.5rem] leading-tight font-semibold fine:group-hover:text-accent">
                {prev.name}
              </span>
            </Link>
          ) : (
            <span />
          )}
          <Link
            href="/projects"
            className="inline-flex min-h-11 items-center self-center text-sm font-medium underline decoration-line-strong underline-offset-[0.3em] sm:justify-self-center fine:hover:text-accent"
          >
            The whole catalogue
          </Link>
          {next ? (
            <Link
              href={`/projects/${next.slug}`}
              className="group grid min-h-11 content-start gap-1 sm:text-right"
            >
              <span className="label">{catalogueNo(next.n)} →</span>
              <span className="font-display text-[1.5rem] leading-tight font-semibold fine:group-hover:text-accent">
                {next.name}
              </span>
            </Link>
          ) : null}
        </div>
        <Shelf
          pieces={pieces}
          current={piece.slug}
          className="mt-14"
          idPrefix="piece-shelf"
          data-print="hide"
        />
      </Container>
    </Page>
  );
}
