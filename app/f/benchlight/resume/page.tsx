import type { Metadata } from "next";
import { ResumeDocument } from "@/flavors/benchlight/components/resume/resume-document";
import { Page } from "@/flavors/benchlight/components/site/page";
import { PageHeader } from "@/flavors/benchlight/components/ui/page-header";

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
        <PageHeader
          part="Curriculum vitae"
          title={page.title}
          lede={page.description}
        />
      </div>
      <ResumeDocument {...resume} />
    </Page>
  );
}
