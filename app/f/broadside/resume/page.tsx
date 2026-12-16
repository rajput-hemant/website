import type { Metadata } from "next";
import { ResumeDocument } from "@/flavors/broadside/components/resume/resume-document";
import { Page } from "@/flavors/broadside/components/site/page";
import { PageHeader } from "@/flavors/broadside/components/ui/page-header";

import { sitePage } from "@/content/site";
import { pageMetadata } from "@/lib/metadata";
import { loadResumeData } from "@/lib/resume/load";

const page = sitePage("/resume");

export function generateMetadata(): Promise<Metadata> {
  return pageMetadata(page);
}

/** The resume-sheet: the resume as one sheet, printed to keep. */
export default async function ResumePage() {
  const resume = await loadResumeData();
  return (
    <Page>
      <div data-print="hide">
        <PageHeader
          n="07"
          kicker="One sheet"
          title={page.title}
          lede={page.description}
        />
      </div>
      <ResumeDocument {...resume} />
    </Page>
  );
}
