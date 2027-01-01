import type { Metadata } from "next";
import { BedStage } from "@/flavors/herbarium/components/key/bed-stage";
import { KeyExplorer } from "@/flavors/herbarium/components/key/key-explorer";
import { PrintedKey } from "@/flavors/herbarium/components/key/printed-key";
import { Page } from "@/flavors/herbarium/components/site/page";
import { Plate } from "@/flavors/herbarium/components/specimen/plate";
import { loadCollection } from "@/flavors/herbarium/lib/collection";
import {
  phenologiesIn,
  phenologyWords,
  roman,
} from "@/flavors/herbarium/lib/herbarium";
import { keyOf } from "@/flavors/herbarium/lib/key-data";
import { encodeBed } from "@/flavors/herbarium/lib/specimen/bed-layout";
import { phenologyOf } from "@/flavors/herbarium/lib/specimen/grow";
import { plateOfBoard } from "@/flavors/herbarium/lib/specimen/plate";
import { cssVars } from "@/flavors/herbarium/lib/utils";

import { sitePage } from "@/content/site";
import { pageMetadata } from "@/lib/metadata";
import { ProjectList } from "@/components/semantic/showcase/project-list";

const page = sitePage("/projects");

export function generateMetadata(): Promise<Metadata> {
  return pageMetadata(page);
}

/**
 * A key to the collection. The couplets on the left are a dichotomous key
 * built from the projects' own data; each answer wilts the specimens it
 * rules out in the bed on the right, until one is left and its sheet grows.
 * The bed is the shared projects list, so every sheet is one link away, and
 * the whole key is printed below, readable without a single click.
 */
export default async function ProjectsPage() {
  const { entries, sheets, flora } = await loadCollection();
  const couplets = keyOf(entries);
  const bed = sheets.map((s) => ({ slug: s.slug, board: s.board }));
  const years = sheets.flatMap((s) => (s.year === null ? [] : [s.year]));
  const range =
    years.length > 0 ? `${Math.min(...years)} to ${Math.max(...years)}` : "";

  return (
    <Page>
      <div className="mx-auto w-full max-w-[96rem] px-gutter pt-[clamp(1.75rem,1rem+2.5vw,3.5rem)]">
        <header className="grid gap-x-10 gap-y-4 border-b border-line-strong pb-6 lg:grid-cols-12 lg:items-end">
          <div className="lg:col-span-7">
            <p className="label">
              {flora}
              {range ? <> &middot; {range}</> : null}
            </p>
            <h1 className="mt-4 text-title">
              A key to the <em>collection</em>
            </h1>
          </div>
          <p className="max-w-[46ch] text-soft lg:col-span-5 lg:justify-self-end">
            {sheets.length} specimens, {couplets.length} couplets. Take the lead
            that fits what you are looking for; the bed thins with every answer
            until one sheet is left.
          </p>
        </header>

        {/*
          A phone sets the bed in the round first, just above the couplet,
          so every answer is seen to wilt it; on a wide screen it stands
          beside the key, over the plots.
        */}
        <div className="mt-6 grid gap-x-12 gap-y-6 lg:mt-8 lg:grid-cols-12 lg:gap-y-8 print:block print:space-y-5">
          <div className="lg:col-span-5 lg:row-span-2 lg:row-start-1">
            {/* Over the live canvas (z-10), so a plate pressed from the bed flies above it. */}
            <div className="key-hold">
              <KeyExplorer couplets={couplets} sheets={sheets} flora={flora} />
            </div>
          </div>

          <BedStage
            plants={bed}
            board={encodeBed(bed)}
            className="order-first lg:order-none lg:col-span-7 lg:col-start-6 lg:row-start-1"
          />

          <section
            aria-labelledby="bed-heading"
            className="mt-6 lg:col-span-7 lg:col-start-6 lg:row-start-2 lg:mt-0"
          >
            <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 border-b border-line-strong pb-3">
              <h2 id="bed-heading" className="label text-ink">
                The bed &middot; in the order collected
              </h2>
              <p className="label">
                {phenologiesIn(entries)
                  .map(
                    (p) =>
                      `${entries.filter((e) => e.params.phenology === p).length} ${phenologyWords[p].word.toLowerCase()}`
                  )
                  .join(" / ")}
              </p>
            </div>
            <ProjectList
              projects={entries.map((e) => e.project)}
              label="Every specimen in the collection"
              className="bed mt-6"
              classNames={{
                item: "bed__plot",
                link: "bed__link",
                name: "bed__name",
                tagline: "bed__tagline",
                year: "bed__year",
                status: "bed__status",
              }}
              statusLabel={(status) => phenologyWords[phenologyOf[status]].word}
              renderExtra={(_, i) => {
                const sheet = sheets[i];
                if (!sheet) return null;
                const drawing = plateOfBoard(sheet.board, "thumb");
                return (
                  <div
                    aria-hidden
                    className="bed__ground"
                    style={cssVars({
                      "--lean": `${i % 2 ? 11 : -13}deg`,
                      "--delay": `${(i % 3) * 70}ms`,
                    })}
                  >
                    <span className="bed__stake">{roman(sheet.n)}</span>
                    {drawing ? (
                      <span className="bed__plant">
                        <Plate drawing={drawing} />
                      </span>
                    ) : null}
                    <span className="bed__binomial binomial">
                      {sheet.genus} {sheet.epithet}
                    </span>
                  </div>
                );
              }}
            />
          </section>
        </div>

        <section
          aria-labelledby="full-key-heading"
          className="key-full mt-section border-t border-line-strong pt-6 print:mt-8"
        >
          <div className="grid gap-x-12 gap-y-6 lg:grid-cols-12">
            <div className="lg:col-span-4">
              <h2 id="full-key-heading" className="text-h2">
                The key <em>in full</em>
              </h2>
              <p className="mt-4 max-w-[36ch] text-soft">
                As a flora prints it. Each lead goes on to the couplet numbered
                at its end, or names the specimen it ends at.
              </p>
            </div>
            <div className="lg:col-span-8">
              <PrintedKey couplets={couplets} sheets={sheets} />
            </div>
          </div>
        </section>
      </div>
    </Page>
  );
}
