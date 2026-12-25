import type { Metadata } from "next";
import { ResumeDocument } from "@/flavors/raking/components/resume/resume-document";
import { StonePlan } from "@/flavors/raking/components/resume/stone-plan";
import { Page } from "@/flavors/raking/components/site/page";
import { planSources } from "@/flavors/raking/lib/garden/plan";
import { planDrawing } from "@/flavors/raking/lib/garden/plan-drawing";

import { sitePage } from "@/content/site";
import { pageMetadata } from "@/lib/metadata";
import { loadResumeData } from "@/lib/resume/load";

const page = sitePage("/resume");

export function generateMetadata(): Promise<Metadata> {
  return pageMetadata(page);
}

/** The curriculum vitae: the resume mounted as a hanging scroll, printed as one sheet. */
export default async function ResumePage() {
  const resume = await loadResumeData();
  return (
    <Page>
      <header data-print="hide" className="rl-room-head">
        <div className="min-w-0">
          <p className="label">Curriculum vitae</p>
          <h1 className="mt-6 text-title">{page.title}</h1>
        </div>
        <p className="max-w-[38ch] text-lead text-soft">
          {page.description} Mounted here as a scroll; it prints as one plain A4
          sheet.
        </p>
      </header>
      <ResumeDocument {...resume} />
      <StonePlan
        groups={resume.skills}
        poster={planDrawing(planSources(resume.skills), 0)}
      />
    </Page>
  );
}
