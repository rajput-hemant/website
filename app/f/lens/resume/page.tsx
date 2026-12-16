import type { Metadata } from "next";
import { ResumeDocument } from "@/flavors/lens/components/resume/resume-document";
import { Page } from "@/flavors/lens/components/site/page";
import { PageHeader } from "@/flavors/lens/components/ui/page-header";

import { sitePage } from "@/content/site";
import { pageMetadata } from "@/lib/metadata";
import { loadResumeData } from "@/lib/resume/load";

const page = sitePage("/resume");

export function generateMetadata(): Promise<Metadata> {
  return pageMetadata(page);
}

/** The data sheet: the resume as one sheet, printed to keep. */
export default async function ResumePage() {
  const resume = await loadResumeData();
  return (
    <Page>
      <div data-print="hide">
        <PageHeader
          plate="07"
          kicker="Data sheet"
          title={page.title}
          lede={page.description}
        />
      </div>
      <ResumeDocument {...resume} />
    </Page>
  );
}
