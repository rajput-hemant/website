import type { Metadata } from "next";
import { ResumeDocument } from "@/flavors/fiducial/components/resume/resume-document";
import { FrameTitle } from "@/flavors/fiducial/components/site/frame-title";
import { Page } from "@/flavors/fiducial/components/site/page";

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
      <div data-print="hide">
        <FrameTitle
          path="/resume"
          part="The logbook, fair copy"
          title={page.title}
          lede={
            <p>
              {page.description} The logbook copied out fair on one sheet, the
              way it prints.
            </p>
          }
        />
      </div>
      <ResumeDocument {...resume} />
    </Page>
  );
}
