import type { Metadata } from "next";
import { ResumeDocument } from "@/flavors/broadside/components/resume/resume-document";
import { Page } from "@/flavors/broadside/components/site/page";

import { sitePage } from "@/content/site";
import { pageMetadata } from "@/lib/metadata";
import { loadResumeData } from "@/lib/resume/load";

const page = sitePage("/resume");

export function generateMetadata(): Promise<Metadata> {
  return pageMetadata(page);
}

/** One line of the imprint: what it is, and the particular. */
function Line({ term, children }: { term: string; children: React.ReactNode }) {
  return (
    <div className="border-t border-line-strong py-2.5">
      <dt className="meta">{term}</dt>
      <dd className="mt-0.5 font-medium">{children}</dd>
    </div>
  );
}

/**
 * Sheet 07, the resume, set as the edition's imprint: the colophon in the
 * margin (what this sheet is, how it prints) beside the one sheet itself,
 * which prints alone.
 */
export default async function ResumePage() {
  const resume = await loadResumeData();
  return (
    <Page>
      <div className="mx-auto grid max-w-[110rem] gap-x-12 gap-y-8 px-gutter pt-[clamp(1rem,0.5rem+2vw,2.5rem)] lg:grid-cols-[15rem_minmax(0,1fr)]">
        <aside
          data-print="hide"
          aria-labelledby="imprint-heading"
          className="lg:sticky lg:top-24 lg:self-start"
        >
          <p className="meta text-ink">Sheet 07 · Imprint</p>
          <h1
            id="imprint-heading"
            className="mt-2 text-[clamp(3rem,1.5rem+4vw,5rem)] leading-[0.86] [font-stretch:70%]"
          >
            {page.title}
          </h1>
          <p className="mt-3 serif text-[1.25rem] leading-snug text-soft">
            {page.description}
          </p>
          <dl className="mt-6 border-b border-line-strong">
            <Line term="Stock">Warm white, in either theme</Line>
            <Line term="Format">A4, two pages</Line>
            <Line term="Set in">Anybody and Instrument Sans</Line>
            <Line term="Printing">From this page, below</Line>
          </dl>
        </aside>
        <ResumeDocument {...resume} />
      </div>
    </Page>
  );
}
