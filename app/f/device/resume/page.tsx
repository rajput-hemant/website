import type { Metadata } from "next";
import { ResumeDocument } from "@/flavors/device/components/resume/resume-document";
import { SkillsJig } from "@/flavors/device/components/resume/skills-jig";
import { Page } from "@/flavors/device/components/site/page";
import { jigOf } from "@/flavors/device/lib/jig";
import { designation } from "@/flavors/device/lib/product";

import { sitePage } from "@/content/site";
import { getProjects, getSiteIdentity } from "@/lib/data";
import { orderProjectsForCatalog } from "@/lib/data/project-order";
import { pageMetadata } from "@/lib/metadata";
import { loadResumeData } from "@/lib/resume/load";

const page = sitePage("/resume");

export function generateMetadata(): Promise<Metadata> {
  return pageMetadata(page);
}

/**
 * The spec sheet: the resume as the unit's datasheet, one white sheet laid
 * on the desk under a document-control strip, printed to keep.
 */
export default async function ResumePage() {
  const [resume, site, projects] = await Promise.all([
    loadResumeData(),
    getSiteIdentity(),
    getProjects(),
  ]);
  const jig = jigOf(resume.skills, orderProjectsForCatalog(projects));
  const model = designation(site.initials);
  return (
    <Page>
      <div
        data-print="hide"
        className="mx-auto max-w-[96rem] px-gutter pt-6 lg:pt-8"
      >
        <div className="flex flex-wrap items-baseline justify-between gap-x-8 gap-y-2 border-b border-line-strong pb-3">
          <h1 className="flex items-baseline gap-3">
            <span className="figure text-label-lg text-faint">07</span>
            <span className="text-h2 leading-none">{page.title}</span>
          </h1>
          <p className="max-w-[52ch] text-sm text-soft">
            <span className="label">Spec sheet, model {model}.</span>{" "}
            {page.description}
          </p>
        </div>
      </div>
      <ResumeDocument {...resume} model={`Model ${model}`} />
      {jig.first ? <SkillsJig jig={jig} /> : null}
    </Page>
  );
}
