import type { Metadata } from "next";
import { ResumeDocument } from "@/flavors/runout/components/resume/resume-document";
import { Page } from "@/flavors/runout/components/site/page";
import { PageHeader } from "@/flavors/runout/components/ui/page-header";

import { sitePage } from "@/content/site";
import { pageMetadata } from "@/lib/metadata";
import { loadResumeData } from "@/lib/resume/load";

const page = sitePage("/resume");

export function generateMetadata(): Promise<Metadata> {
  return pageMetadata(page);
}

/** The one-sheet: the resume as a label would send it with a promo, printed to keep. */
export default async function ResumePage() {
  const resume = await loadResumeData();
  return (
    <Page>
      <div data-print="hide">
        <PageHeader
          number={7}
          kicker="One-sheet"
          title={page.title}
          lede={page.description}
        />
      </div>
      <ResumeDocument {...resume} />
    </Page>
  );
}
