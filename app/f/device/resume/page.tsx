import type { Metadata } from "next";
import { ResumeDocument } from "@/flavors/device/components/resume/resume-document";
import { Page } from "@/flavors/device/components/site/page";
import { PageHeader } from "@/flavors/device/components/site/page-header";
import { designation } from "@/flavors/device/lib/product";

import { sitePage } from "@/content/site";
import { getSiteIdentity } from "@/lib/data";
import { pageMetadata } from "@/lib/metadata";
import { loadResumeData } from "@/lib/resume/load";

const page = sitePage("/resume");

export function generateMetadata(): Promise<Metadata> {
  return pageMetadata(page);
}

/** The spec sheet: the resume as one datasheet, printed to keep. */
export default async function ResumePage() {
  const [resume, site] = await Promise.all([
    loadResumeData(),
    getSiteIdentity(),
  ]);
  return (
    <Page>
      <div data-print="hide">
        <PageHeader href="/resume" title={page.title} lede={page.description} />
      </div>
      <ResumeDocument
        {...resume}
        model={`Model ${designation(site.initials)}`}
      />
    </Page>
  );
}
