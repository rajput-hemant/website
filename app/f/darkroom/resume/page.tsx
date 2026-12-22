import type { Metadata } from "next";
import { ResumeDocument } from "@/flavors/darkroom/components/resume/resume-document";
import { Page } from "@/flavors/darkroom/components/site/page";
import { TitleRow } from "@/flavors/darkroom/components/site/title-row";

import { sitePage } from "@/content/site";
import { pageMetadata } from "@/lib/metadata";
import { loadResumeData } from "@/lib/resume/load";

const page = sitePage("/resume");

export function generateMetadata(): Promise<Metadata> {
  return pageMetadata(page);
}

/**
 * The fibre print: the resume as one sheet, printed to keep. It lands out
 * of the wash on load, curling flat as it comes up; on paper it is just the
 * sheet.
 */
export default async function ResumePage() {
  const resume = await loadResumeData();
  return (
    <Page>
      <div data-print="hide">
        <TitleRow
          frame="▸07"
          kicker="Out of the wash"
          title={page.title}
          lede={page.description}
        />
      </div>
      <div className="wash-in">
        <ResumeDocument {...resume} />
      </div>
    </Page>
  );
}
