import type { Metadata } from "next";
import { ResumeDocument } from "@/flavors/survey/components/resume/resume-document";
import { SheetHead } from "@/flavors/survey/components/sheet/sheet-head";
import { Page } from "@/flavors/survey/components/site/page";

import { sitePage } from "@/content/site";
import { pageMetadata } from "@/lib/metadata";
import { loadResumeData } from "@/lib/resume/load";

const page = sitePage("/resume");

export function generateMetadata(): Promise<Metadata> {
  return pageMetadata(page);
}

/** The printed sheet: the resume on one day sheet, ready to print. */
export default async function ResumePage() {
  const resume = await loadResumeData();
  return (
    <Page>
      <div data-print="hide">
        <SheetHead
          current="/resume"
          place="Printed sheet"
          title={page.title}
          lede={page.description}
        />
      </div>
      <ResumeDocument {...resume} />
    </Page>
  );
}
