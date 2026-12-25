import type { Metadata } from "next";
import { CombRack } from "@/flavors/ebru/components/resume/comb-rack";
import {
  ResumeBar,
  ResumeDocument,
} from "@/flavors/ebru/components/resume/resume-document";
import { Page } from "@/flavors/ebru/components/site/page";

import { sitePage } from "@/content/site";
import { pageMetadata } from "@/lib/metadata";
import { loadResumeData } from "@/lib/resume/load";

const page = sitePage("/resume");

export function generateMetadata(): Promise<Metadata> {
  return pageMetadata(page);
}

/**
 * The curriculum vitae: the resume as one sheet, printed to keep, and
 * over it on screen the comb rack, a comb for each group of skills, set
 * beside the heading on a wide screen so the sheet's head is in the first
 * screen. The sheet's print line closes the heading, and on a phone the
 * rack folds to its heading until it is opened, so the sheet comes soon.
 */
export default async function ResumePage() {
  const resume = await loadResumeData();
  return (
    <Page>
      <div data-print="hide" className="eb-figure eb-resume-top">
        <header className="eb-card-head">
          <p className="label">The recipe book · Curriculum vitae</p>
          <h1 className="mt-4 text-title">{page.title}</h1>
          <p className="mt-4 max-w-[44ch] text-soft">{page.description}</p>
          <p className="mt-3 caption text-soft italic">
            The whole recipe on one card, ready to pin over the bench.
          </p>
          {resume.skills.length > 0 ? (
            <p className="mt-8 hidden max-w-[40ch] text-sm text-soft lg:block">
              Beside it, the comb rack: {resume.skills.length} combs, a tine for
              each skill. Take one down and draw it through the stripes: the
              more tines, the finer it combs.
            </p>
          ) : null}
          <ResumeBar
            resumeUrl={resume.profile.resumeUrl}
            className="mt-6 justify-center gap-x-6 lg:mt-10 lg:justify-start"
          />
        </header>
        {resume.skills.length > 0 ? <CombRack groups={resume.skills} /> : null}
      </div>
      <ResumeDocument {...resume} bar={false} />
    </Page>
  );
}
