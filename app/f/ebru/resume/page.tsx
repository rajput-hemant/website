import type { Metadata } from "next";
import { ResumeDocument } from "@/flavors/ebru/components/resume/resume-document";
import { Page } from "@/flavors/ebru/components/site/page";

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
      <div data-print="hide" className="eb-figure">
        <header className="eb-card-head">
          <p className="label">The recipe book · Curriculum vitae</p>
          <h1 className="mt-4 text-title">{page.title}</h1>
          <p className="mt-4 max-w-[44ch] text-soft">{page.description}</p>
          <p className="mt-3 caption text-soft italic">
            The whole recipe on one card, ready to pin over the bench.
          </p>
        </header>
      </div>
      <ResumeDocument {...resume} />
    </Page>
  );
}
