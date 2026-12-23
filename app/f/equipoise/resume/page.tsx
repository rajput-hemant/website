import type { Metadata } from "next";
import { ResumeDocument } from "@/flavors/equipoise/components/resume/resume-document";
import { Page } from "@/flavors/equipoise/components/site/page";
import { PencilChronology } from "@/flavors/equipoise/components/wall/pencil-chronology";
import { Pinned } from "@/flavors/equipoise/components/wall/pinned";

import { sitePage } from "@/content/site";
import { pageMetadata } from "@/lib/metadata";
import { loadResumeData } from "@/lib/resume/load";

const page = sitePage("/resume");

export function generateMetadata(): Promise<Metadata> {
  return pageMetadata(page);
}

/**
 * The curriculum vitae pinned to the studio wall, with the career sketched
 * in pencil on a sheet beside it. Only the CV prints: one sheet, black on
 * white.
 */
export default async function ResumePage() {
  const resume = await loadResumeData();
  return (
    <Page>
      <div className="eq-wall">
        <div className="mx-auto grid max-w-[96rem] gap-x-10 gap-y-10 px-gutter py-[clamp(2rem,1.5rem+2.5vw,4.5rem)] lg:grid-cols-12 print:block print:p-0">
          <div data-print="hide" className="lg:col-span-4">
            <p className="label">Curriculum vitae</p>
            <h1 className="mt-5 text-title">{page.title}</h1>
            <p className="mt-6 max-w-[32ch] text-lead text-soft">
              {page.description}
            </p>
            {resume.experience.length > 0 ? (
              <Pinned
                id="pencil"
                as="section"
                aria-labelledby="pencil-heading"
                className="eq-paper mt-10 p-5 pt-7"
              >
                <h2 id="pencil-heading" className="label">
                  Chronology, in pencil
                </h2>
                <PencilChronology
                  roles={resume.experience}
                  today={new Date()}
                  className="mt-4"
                />
              </Pinned>
            ) : null}
          </div>
          <ResumeDocument {...resume} className="eq-cv min-w-0 lg:col-span-8" />
        </div>
      </div>
    </Page>
  );
}
