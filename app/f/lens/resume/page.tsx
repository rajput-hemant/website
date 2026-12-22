import type { Metadata } from "next";
import { ResumeDocument } from "@/flavors/lens/components/resume/resume-document";
import { Page } from "@/flavors/lens/components/site/page";

import { sitePage } from "@/content/site";
import { pageMetadata } from "@/lib/metadata";
import { loadResumeData } from "@/lib/resume/load";

const page = sitePage("/resume");

export function generateMetadata(): Promise<Metadata> {
  return pageMetadata(page);
}

/**
 * The data sheet: a strip like the edge of a catalogue page (what it is,
 * and that it prints), then the resume as one white sheet on the bench.
 */
export default async function ResumePage() {
  const resume = await loadResumeData();
  return (
    <Page>
      <div
        data-print="hide"
        className="mx-auto grid max-w-[100rem] gap-x-10 gap-y-3 px-gutter pt-[clamp(2rem,1rem+3vw,4rem)] sm:grid-cols-[auto_minmax(0,1fr)_auto] sm:items-baseline"
      >
        <p className="micro">
          <span className="text-ink">Plate 07</span> · Data sheet
        </p>
        <h1 className="text-h2">
          {page.title}
          <span className="sr-only">: {page.description}</span>
        </h1>
        <p className="micro sm:text-right">One sheet · prints on A4</p>
      </div>
      <ResumeDocument {...resume} />
    </Page>
  );
}
