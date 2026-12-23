import type { Metadata } from "next";
import { ResumeDocument } from "@/flavors/almanac/components/resume/resume-document";
import { Page } from "@/flavors/almanac/components/site/page";
import { RunningHead } from "@/flavors/almanac/components/site/running-head";

import { sitePage } from "@/content/site";
import { pageMetadata } from "@/lib/metadata";
import { loadResumeData } from "@/lib/resume/load";

const page = sitePage("/resume");

export function generateMetadata(): Promise<Metadata> {
  return pageMetadata(page);
}

/** The abstract: the resume as one sheet, printed to keep. */
export default async function ResumePage() {
  const resume = await loadResumeData();
  return (
    <Page>
      <div
        data-print="hide"
        className="mx-auto w-full max-w-[90rem] px-gutter pt-[clamp(1.25rem,0.8rem+1.6vw,2.5rem)]"
      >
        <RunningHead href="/resume" folio="Two leaves, A4" />
        <div className="mt-6 grid gap-x-12 gap-y-3 border-b-2 border-ink pb-6 lg:grid-cols-12 lg:items-end">
          <h1 className="text-display lg:col-span-6">
            The <em>abstract</em>
          </h1>
          <p className="max-w-[40ch] italic-serif text-lead text-soft lg:col-span-6 lg:pb-2">
            {page.description} The whole almanac, reduced to what a reader needs
            in one sitting.
          </p>
        </div>
      </div>
      <ResumeDocument {...resume} />
    </Page>
  );
}
