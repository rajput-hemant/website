import type { Metadata } from "next";
import Link from "next/link";
import { GlazeChart } from "@/flavors/kiln/components/resume/glaze-chart";
import { ResumeDocument } from "@/flavors/kiln/components/resume/resume-document";
import { Page } from "@/flavors/kiln/components/site/page";
import { linkClass } from "@/flavors/kiln/components/ui/link-class";
import { glazeChart } from "@/flavors/kiln/lib/glaze-chart";

import { sitePage } from "@/content/site";
import { getProjects } from "@/lib/data";
import { pageMetadata } from "@/lib/metadata";
import { loadResumeData } from "@/lib/resume/load";

const page = sitePage("/resume");

export function generateMetadata(): Promise<Metadata> {
  return pageMetadata(page);
}

/**
 * The curriculum: the kiln log copied fair onto one sheet, clipped to the
 * studio board beside its docket. The sheet is what prints; the docket
 * and the clip stay on the wall.
 */
export default async function ResumePage() {
  const [resume, projects] = await Promise.all([
    loadResumeData(),
    getProjects(),
  ]);
  const chart = glazeChart(resume.skills, projects);
  const roles = resume.experience.length;
  return (
    <Page>
      <div className="mx-auto grid w-full max-w-[96rem] gap-x-12 gap-y-8 px-gutter pt-[clamp(1.5rem,0.8rem+2vw,3rem)] xl:grid-cols-[17rem_minmax(0,1fr)] xl:grid-rows-[auto_1fr] print:block print:p-0">
        <aside
          data-print="hide"
          aria-labelledby="resume-heading"
          className="docket xl:col-start-1 xl:row-start-1"
        >
          <p className="label">
            Kiln Book <span aria-hidden>·</span> the resume
          </p>
          <h1 id="resume-heading" className="mt-3 text-h2">
            The log, <em>copied fair</em>
          </h1>
          <p className="mt-3 text-soft">{page.description}</p>
          <dl className="mt-5 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 border-t border-line-strong pt-3 text-sm">
            <dt className="label">Fired by</dt>
            <dd>{resume.profile.name}</dd>
            <dt className="label">Firings</dt>
            <dd className="figures">{roles}</dd>
            <dt className="label">Pieces</dt>
            <dd className="figures">{resume.projects.length} shown</dd>
          </dl>
          <p className="mt-4 text-sm text-soft">
            Every firing at length is in{" "}
            <Link href="/work" className={`text-ink ${linkClass}`}>
              the kiln log
            </Link>
            .
          </p>
        </aside>
        <div className="clipboard xl:col-start-2 xl:row-span-2 xl:row-start-1">
          <span aria-hidden data-print="hide" className="clip" />
          <ResumeDocument {...resume} />
        </div>
        {/* After the sheet on a phone, beside it under the docket from xl. */}
        {chart.length > 0 ? (
          <div
            data-print="hide"
            className="xl:col-start-1 xl:row-start-2 xl:self-start"
          >
            <GlazeChart rows={chart} sheetSelector=".vitae" />
          </div>
        ) : null}
      </div>
    </Page>
  );
}
