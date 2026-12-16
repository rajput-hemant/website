import type { Metadata } from "next";
import { PageHeader } from "@/flavors/enfilade/components/primitives/page-header";
import { ResumeDocument } from "@/flavors/enfilade/components/resume/resume-document";
import { Page } from "@/flavors/enfilade/components/site/page";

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
          gallery={null}
          room="Curriculum vitae"
          title={page.title}
          lede={page.description}
        />
      </div>
      <ResumeDocument {...resume} />
    </Page>
  );
}
