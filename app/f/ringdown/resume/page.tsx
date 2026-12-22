import type { Metadata } from "next";
import { ResumeDocument } from "@/flavors/ringdown/components/resume/resume-document";
import { Page } from "@/flavors/ringdown/components/site/page";

import { sitePage } from "@/content/site";
import { pageMetadata } from "@/lib/metadata";
import { loadResumeData } from "@/lib/resume/load";

const page = sitePage("/resume");

export function generateMetadata(): Promise<Metadata> {
  return pageMetadata(page);
}

/**
 * The curriculum vitae: the last plate of the catalogue, the resume pulled
 * as one sheet on good paper inside its platemark, ready to print.
 */
export default async function ResumePage() {
  const resume = await loadResumeData();
  return (
    <Page>
      <header data-print="hide" className="rd-cv-head">
        <p className="label">Part VIII · The last plate</p>
        <h1 className="rd-cv-title">{page.title}</h1>
        <p className="rd-cv-lede">{page.description}</p>
      </header>
      <ResumeDocument {...resume} />
    </Page>
  );
}
