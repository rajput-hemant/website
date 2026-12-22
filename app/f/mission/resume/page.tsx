import type { Metadata } from "next";
import { ResumeDocument } from "@/flavors/mission/components/resume/resume-document";
import { ManualHead } from "@/flavors/mission/components/site/manual-head";
import { Page } from "@/flavors/mission/components/site/page";
import { flightPlan } from "@/flavors/mission/lib/flight";

import { sitePage } from "@/content/site";
import { getExperience } from "@/lib/data";
import { pageMetadata } from "@/lib/metadata";
import { loadResumeData } from "@/lib/resume/load";

const page = sitePage("/resume");

export function generateMetadata(): Promise<Metadata> {
  return pageMetadata(page);
}

/** The crew record: the resume as one printable sheet. */
export default async function ResumePage() {
  const [resume, experience] = await Promise.all([
    loadResumeData(),
    getExperience(),
  ]);
  const flight = flightPlan(experience, resume.projects, new Date());
  return (
    <Page>
      <div data-print="hide">
        <ManualHead
          section="8.0"
          job="Crew record · one sheet"
          title={page.title}
          lede={page.description}
          facts={[
            { label: "Phases", value: String(flight.phases.length) },
            { label: "Missions", value: String(resume.projects.length) },
            { label: "Format", value: "Print or PDF" },
          ]}
        />
      </div>
      <ResumeDocument {...resume} />
    </Page>
  );
}
