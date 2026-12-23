import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Caption } from "@/flavors/kiln/components/catalogue/caption";
import { Recipe } from "@/flavors/kiln/components/catalogue/recipe";
import { Shelf } from "@/flavors/kiln/components/catalogue/shelf";
import { PlainImage } from "@/flavors/kiln/components/link-preview/plain-image";
import { Page } from "@/flavors/kiln/components/site/page";
import { buttonClass } from "@/flavors/kiln/components/ui/button";
import { RichText } from "@/flavors/kiln/components/ui/rich-text";
import { TestTileArt } from "@/flavors/kiln/components/wheel/test-tile";
import { WheelBench } from "@/flavors/kiln/components/wheel/wheel-bench";
import {
  catalogue,
  catalogueNo,
  catalogueYear,
  pad2,
  thrown,
} from "@/flavors/kiln/lib/catalogue";
import { cdnSrcSet } from "@/flavors/kiln/lib/cdn-image";
import {
  splitAtName,
  testTiles,
  type TestTile,
} from "@/flavors/kiln/lib/tiles";
import { cutReading } from "@/flavors/kiln/lib/vessel/cut";
import { glazes } from "@/flavors/kiln/lib/vessel/glaze";
import { throwSection } from "@/flavors/kiln/lib/vessel/profile";

import { orderProjectsForCatalog } from "@/lib/data/project-order";
import {
  loadProjectShowcase,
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
 * One piece on the wheel: the pot to spin, a wire to cut a half-section
 * through it, and its glaze test tiles (the stack) to dip it in, beside the
 * catalogue entry: the caption, the maker's notes in parts, the firing
 * record, a studio photograph when there is one, and the shelf.
 */
export default async function ProjectPage({ params }: Props) {
  const { slug } = await params;
  const result = await loadProjectShowcase(slug, orderProjectsForCatalog);
  if (!result) notFound();
  const { project, projects, index, sections } = result;
  const pieces = catalogue(projects, catalogueYear(projects));
  const piece = pieces[index];
  if (!piece) notFound();
  const prev = pieces[index - 1];
  const next = pieces[index + 1];
  const section = throwSection(piece.params);
  // The tiles are drawn here, on the server, so their art ships as markup.
  // So is what each tile reads out, so the quotes cost the bench nothing.
  const tiles = testTiles(piece.recipe, sections, piece.params.glaze).map(
    (tile, i) => ({
      material: tile.material,
      parts: tile.parts,
      glaze: tile.glaze,
      glazeName: glazes[tile.glaze].name,
      art: (
        <TestTileArt glaze={tile.glaze} seed={i * 7 + 3} className="tile-art" />
      ),
      reading: <TileReading tile={tile} />,
    })
  );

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
      <div className="mx-auto grid w-full max-w-[96rem] gap-x-14 gap-y-10 px-gutter pt-[clamp(1.25rem,0.6rem+2vw,2.5rem)] lg:grid-cols-12">
        <div className="min-w-0 lg:col-span-6 lg:col-start-7 lg:row-start-1 xl:col-span-5 xl:col-start-8">
          <p className="label">
            Kiln Book <span aria-hidden>·</span> {catalogueNo(piece.n)} of{" "}
            {pieces.length}, on the wheel
          </p>
          <h1 className="mt-4 -ml-[0.04em] text-title [overflow-wrap:anywhere]">
            {project.name}
          </h1>
          <p className="mt-4 max-w-[36ch] text-lead text-soft">
            {project.tagline}
          </p>
          <div className="mt-7 border-t border-line-strong pt-5">
            <Caption piece={piece} named={false} />
          </div>
          {links.length > 0 ? (
            <div data-print="hide" className="mt-7 flex flex-wrap gap-3">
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
          {links.length > 0 ? (
            <ul className="mt-5 hidden text-sm print:block">
              {links.map((link) => (
                <li key={link.href}>
                  {link.label}: {link.href}
                </li>
              ))}
            </ul>
          ) : null}
        </div>

        <section
          aria-label="The pot on the wheel"
          className="min-w-0 lg:col-span-6 lg:col-start-1 lg:row-span-3 lg:row-start-1 xl:col-span-7"
        >
          <div className="lg:sticky lg:top-4">
            <WheelBench
              board={piece.board}
              name={project.name}
              ownGlaze={piece.glaze}
              ownArt={
                <TestTileArt
                  glaze={piece.params.glaze}
                  seed={0}
                  className="tile-art"
                />
              }
              tiles={tiles}
              figures={cutReading(section, piece.params.wall)}
            />
          </div>
        </section>

        <div className="min-w-0 lg:col-span-6 lg:col-start-7 xl:col-span-5 xl:col-start-8">
          <section aria-labelledby="notes-heading">
            <h2 id="notes-heading" className="label">
              Maker&apos;s notes, in {sections.length}{" "}
              {sections.length === 1 ? "part" : "parts"}
            </h2>
            <ol className="mt-4 grid gap-7">
              {sections.map((part, i) => (
                <li
                  key={part.id}
                  id={part.id}
                  className="grid scroll-mt-8 grid-cols-[2.25rem_minmax(0,1fr)] gap-x-3"
                >
                  <span
                    aria-hidden
                    className="pt-1 folio text-[1.5rem] leading-none text-faint"
                  >
                    {pad2(i + 1)}
                  </span>
                  <div className="min-w-0">
                    {part.heading ? (
                      <h3 className="mb-2 text-h3">{part.heading}</h3>
                    ) : null}
                    <RichText value={part.body} className="text-lead" />
                  </div>
                </li>
              ))}
            </ol>
          </section>

          {/*
            On paper the test tiles are a plain recipe, parts of a hundred,
            set beside the firing record so the entry fits two sheets.
          */}
          <div className="print:mt-10 print:grid print:grid-cols-2 print:gap-x-8">
            <section
              aria-labelledby="recipe-heading"
              className="mt-14 hidden print:mt-0 print:block"
            >
              <h2 id="recipe-heading" className="label">
                Glaze recipe, the stack in parts
              </h2>
              <Recipe
                lines={piece.recipe}
                id="recipe-heading"
                className="mt-4"
              />
            </section>

            <section
              aria-labelledby="record-heading"
              className="mt-14 break-inside-avoid print:mt-0"
            >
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
        </div>
      </div>

      {project.image ? (
        <section
          aria-labelledby="photo-heading"
          className="mx-auto mt-section w-full max-w-[96rem] px-gutter"
        >
          <h2 id="photo-heading" className="label">
            Studio photograph
          </h2>
          <figure className="tile mt-4 p-[clamp(0.75rem,0.4rem+1.6vw,2rem)]">
            {/*
              A plain image with the CDN's own widths: no image runtime is
              shipped to the page (the route is at its budget).
            */}
            <PlainImage
              src={project.image.url}
              {...cdnSrcSet(project.image.url)}
              sizes="(min-width: 96rem) 90rem, 100vw"
              alt={project.image.alt}
              width={project.image.width}
              height={project.image.height}
              loading="lazy"
              decoding="async"
              className="h-auto w-full"
              style={
                project.image.blurDataUrl
                  ? {
                      backgroundImage: `url(${project.image.blurDataUrl})`,
                      backgroundSize: "cover",
                    }
                  : undefined
              }
            />
            <figcaption className="mt-3 label">
              {catalogueNo(piece.n)}, {project.name}, in use
            </figcaption>
          </figure>
        </section>
      ) : null}

      <nav
        aria-label="Neighbouring pieces"
        className="mx-auto mt-section w-full max-w-[96rem] px-gutter"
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
            href={`/projects#project-${piece.slug}`}
            className="inline-flex min-h-11 items-center self-center text-sm font-medium underline decoration-line-strong underline-offset-[0.3em] sm:justify-self-center fine:hover:text-accent"
          >
            Back to the shelf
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
      </nav>
    </Page>
  );
}

/** What a tile reads out when chosen: its clauses, the name marked. */
function TileReading({ tile }: { tile: TestTile }) {
  if (tile.quotes.length > 0)
    return (
      <blockquote className="mt-2 grid gap-2">
        {tile.quotes.map((quote) => {
          const at = splitAtName(quote, tile.material);
          return (
            <p key={quote} className="font-display text-[1.25rem] leading-snug">
              &ldquo;
              {at ? (
                <>
                  {at[0]}
                  <mark className="tile-mark">{at[1]}</mark>
                  {at[2]}
                </>
              ) : (
                quote
              )}
              &rdquo;
            </p>
          );
        })}
      </blockquote>
    );
  if (tile.beside)
    return (
      <p className="mt-2 text-soft">
        The maker&apos;s notes name {tile.material} only beside {tile.beside},
        in the line that tile quotes; it is {tile.parts} parts of the hundred in
        this glaze.
      </p>
    );
  return (
    <p className="mt-2 text-soft">
      The maker&apos;s notes do not name {tile.material}; it is {tile.parts}{" "}
      parts of the hundred in this glaze.
    </p>
  );
}
