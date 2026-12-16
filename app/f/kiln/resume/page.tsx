import type { Metadata } from "next";
import { ResumeDocument } from "@/flavors/kiln/components/resume/resume-document";
import { Page } from "@/flavors/kiln/components/site/page";
import { PageHeader } from "@/flavors/kiln/components/ui/page-header";
import { roomOf } from "@/flavors/kiln/content";

import { sitePage } from "@/content/site";
import { pageMetadata } from "@/lib/metadata";
import { loadResumeData } from "@/lib/resume/load";

const page = sitePage("/resume");

export function generateMetadata(): Promise<Metadata> {
  return pageMetadata(page);
}

/** The curriculum: the resume as one sheet, printed to keep. */
export default async function ResumePage() {
  const resume = await loadResumeData();
  return (
    <Page>
      <div data-print="hide">
        <PageHeader
          room={roomOf("/resume")}
          title={page.title}
          lede={page.description}
        />
      </div>
      <ResumeDocument {...resume} />
    </Page>
  );
}
