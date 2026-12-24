import type { Metadata } from "next";
import { ResumeDocument } from "@/flavors/nephele/components/resume/resume-document";
import { Page } from "@/flavors/nephele/components/site/page";
import { SunshineCard } from "@/flavors/nephele/components/sunshine/sunshine-card";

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
      <header data-print="hide" className="nf-form-head">
        <p className="label">Form CV · The observer&rsquo;s particulars</p>
        <h1 className="mt-5 text-title">{page.title}</h1>
        <p className="mt-5 max-w-[40ch] text-lead text-soft">
          {page.description} One sheet, set to print in black on white.
        </p>
      </header>
      <SunshineCard
        experience={resume.experience}
        education={resume.education}
        projects={resume.projects}
      />
      <ResumeDocument {...resume} />
    </Page>
  );
}
