import type { Metadata } from "next";
import { CardIndex } from "@/flavors/herbarium/components/objects/card-index";
import { ResumeDocument } from "@/flavors/herbarium/components/resume/resume-document";
import { Page } from "@/flavors/herbarium/components/site/page";
import { Sprig } from "@/flavors/herbarium/components/specimen/sprig";
import { loadCollection } from "@/flavors/herbarium/lib/collection";

import { sitePage } from "@/content/site";
import { pageMetadata } from "@/lib/metadata";
import { loadResumeData } from "@/lib/resume/load";

const page = sitePage("/resume");

export function generateMetadata(): Promise<Metadata> {
  return pageMetadata(page);
}

/**
 * The fair copy of the collector's notebook: the resume as one sheet laid
 * on the cabinet's board, a pasted label naming it (and, on a wide screen,
 * the collection's newest sheet beside it), printed to keep.
 */
export default async function ResumePage() {
  const [resume, { sheets }] = await Promise.all([
    loadResumeData(),
    loadCollection(),
  ]);
  // The collection is catalogued oldest first: its last sheet is the newest.
  const newest = sheets.at(-1);
  return (
    <Page>
      <div
        data-print="hide"
        className="mx-auto w-full max-w-[96rem] px-gutter pt-[clamp(1.75rem,1rem+2.5vw,3.5rem)]"
      >
        <div className="flex items-end justify-between gap-10">
          <div className="pasted-label">
            <p className="label">Field notebook &middot; fair copy</p>
            <h1 className="mt-2 text-h2">
              Curriculum <em>vitae</em>
            </h1>
            <p className="mt-2 max-w-[40ch] text-sm text-soft">
              {page.description}
            </p>
            <p className="mt-1">
              <a
                href="#vitae"
                className="inline-flex min-h-11 items-center text-sm underline decoration-accent underline-offset-[0.2em]"
              >
                The vitae itself, below the card index
              </a>
            </p>
          </div>
          {newest ? (
            <Sprig
              sheet={newest}
              note="Last pressed"
              className="max-lg:hidden"
            />
          ) : null}
        </div>
        <CardIndex {...resume} />
      </div>
      <div id="vitae" className="vitae-board scroll-mt-8">
        <ResumeDocument {...resume} />
      </div>
    </Page>
  );
}
