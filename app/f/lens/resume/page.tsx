import type { Metadata } from "next";
import { ResumeDocument } from "@/flavors/lens/components/resume/resume-document";
import { TrialFrame } from "@/flavors/lens/components/resume/trial-frame";
import { Page } from "@/flavors/lens/components/site/page";
import { trialLenses } from "@/flavors/lens/lib/trial";

import { sitePage } from "@/content/site";
import { pageMetadata } from "@/lib/metadata";
import { loadResumeData } from "@/lib/resume/load";

const page = sitePage("/resume");

export function generateMetadata(): Promise<Metadata> {
  return pageMetadata(page);
}

/**
 * The data sheet: a strip like the edge of a catalogue page (what it is,
 * and that it prints), then the resume as one white sheet on the bench,
 * then the trial frame, where the skills are read one lens at a time.
 */
export default async function ResumePage() {
  const resume = await loadResumeData();
  const lenses = trialLenses(resume.skills);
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
      {lenses.length > 0 ? (
        <section
          aria-labelledby="trial-heading"
          data-print="hide"
          className="mx-auto max-w-[100rem] px-gutter pb-section"
        >
          <div className="mb-10 grid gap-3 border-t border-ink pt-4 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] sm:items-baseline">
            <h2 id="trial-heading" className="text-h2">
              The trial <em>frame</em>
            </h2>
            <p className="max-w-[48ch] text-soft">
              The skills, one group to a lens, each lens as strong as the group
              is long. Put one in the frame to read its group on the chart.
            </p>
          </div>
          <TrialFrame lenses={lenses} />
        </section>
      ) : null}
    </Page>
  );
}
