import type { Metadata } from "next";
import { FinishChip } from "@/flavors/kiln/components/catalogue/finish-chip";
import { ShelfRail } from "@/flavors/kiln/components/shelf/shelf-rail";
import { StockBook } from "@/flavors/kiln/components/shelf/stock-book";
import { Page } from "@/flavors/kiln/components/site/page";
import {
  catalogue,
  catalogueYear,
  finishesIn,
} from "@/flavors/kiln/lib/catalogue";
import { finishes } from "@/flavors/kiln/lib/vessel/glaze";

import { sitePage } from "@/content/site";
import { getProjects } from "@/lib/data";
import { orderProjectsForCatalog } from "@/lib/data/project-order";
import { pageMetadata } from "@/lib/metadata";

const page = sitePage("/projects");

export function generateMetadata(): Promise<Metadata> {
  return pageMetadata(page);
}

/**
 * The pieces: the studio shelf, scrolled sideways, every pot at one scale
 * in catalogue order with its lot card under it; then the legend of
 * finishes and the stock book, every measurement in one table.
 */
export default async function ProjectsPage() {
  const projects = orderProjectsForCatalog(await getProjects());
  const pieces = catalogue(projects, catalogueYear(projects));
  const legend = finishesIn(pieces).map((finish) => ({
    finish,
    count: pieces.filter((p) => p.finish === finish).length,
    piece: pieces.find((p) => p.finish === finish),
  }));

  return (
    <Page>
      <header className="mx-auto grid w-full max-w-[96rem] gap-x-10 gap-y-4 px-gutter pt-[clamp(1.5rem,0.8rem+2vw,3rem)] md:grid-cols-[minmax(0,1fr)_auto] md:items-end">
        <div>
          <p className="label">
            Kiln Book <span aria-hidden>·</span> the pieces, {pieces.length} on
            one shelf
          </p>
          <h1 className="mt-3 -ml-[0.04em] text-title">
            The studio <em>shelf</em>
          </h1>
        </div>
        <div className="grid gap-3 md:w-[26rem]">
          <p className="text-soft">
            {page.description} Every pot stands at one scale, so a tea bowl
            reads small beside a bottle.{" "}
            <span data-print="hide">
              Scroll or drag along the shelf; the middle piece turns to its best
              side, and a mouse can turn it further.
            </span>
          </p>
          <div data-rail-controls="" data-print="hide" className="min-h-11" />
        </div>
      </header>

      <div className="mt-6">
        <ShelfRail projects={projects} pieces={pieces} />
      </div>

      <section
        aria-labelledby="legend-heading"
        className="mx-auto mt-[clamp(2.5rem,1.5rem+3vw,4.5rem)] grid w-full max-w-[96rem] gap-x-14 gap-y-10 px-gutter lg:grid-cols-[18rem_minmax(0,1fr)]"
      >
        <div>
          <h2 id="legend-heading" className="label">
            Finishes on the shelf
          </h2>
          <ul className="mt-4 grid gap-3">
            {legend.map(({ finish, count, piece }) => (
              <li
                key={finish}
                className="grid grid-cols-[1.25rem_minmax(0,1fr)_auto] items-baseline gap-x-2 border-b border-line pb-3"
              >
                {piece ? <FinishChip piece={piece} /> : <span />}
                <span>
                  <span className="block font-display text-[1.375rem] leading-tight font-semibold">
                    {finishes[finish].word}
                  </span>
                  <span className="text-sm text-soft">
                    {finishes[finish].firing}
                  </span>
                </span>
                <span className="label figures">{count}</span>
              </li>
            ))}
          </ul>
          <p className="mt-5 text-sm text-soft">
            A pot&apos;s height is the seasons it has spent on the wheel; its
            form counts the tools in its stack; its finish is how far through
            the kiln it is.
          </p>
        </div>
        <StockBook pieces={pieces} />
      </section>
    </Page>
  );
}
