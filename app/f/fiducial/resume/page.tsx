import type { Metadata } from "next";
import { Calorimeter } from "@/flavors/fiducial/components/resume/calorimeter";
import { ResumeDocument } from "@/flavors/fiducial/components/resume/resume-document";
import { Page } from "@/flavors/fiducial/components/site/page";
import { PointerLean } from "@/flavors/fiducial/components/site/pointer-lean";

import { sitePage } from "@/content/site";
import { pageMetadata } from "@/lib/metadata";
import { loadResumeData } from "@/lib/resume/load";

const page = sitePage("/resume");

export function generateMetadata(): Promise<Metadata> {
  return pageMetadata(page);
}

/** The curriculum vitae: the resume as one sheet, printed to keep. */
export default async function ResumePage() {
  const resume = await loadResumeData();
  return (
    <Page>
      <section aria-labelledby="resume-title" className="fd-stand">
        <div data-print="hide" className="fd-stand-head">
          <p aria-hidden className="fd-stand-tag">
            <span>Curriculum vitae</span>
            <span>Fair copy · one sheet</span>
          </p>
          <h1 id="resume-title" className="fd-stand-title">
            {page.title}
          </h1>
          <p className="fd-stand-lede">
            {page.description} The logbook copied out fair on one sheet, the way
            it prints.
          </p>
        </div>
        <PointerLean className="fd-stand-copy" target=".fd-sheet" degrees={3}>
          <ResumeDocument {...resume} />
        </PointerLean>
      </section>
      <Calorimeter layers={resume.skills} />
    </Page>
  );
}
