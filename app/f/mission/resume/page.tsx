import type { Metadata } from "next";
import { MissionPatch } from "@/flavors/mission/components/flight/patch";
import {
  ResumeDocument,
  type SheetMarks,
} from "@/flavors/mission/components/resume/resume-document";
import { ManualHead } from "@/flavors/mission/components/site/manual-head";
import { Page } from "@/flavors/mission/components/site/page";
import {
  designations,
  flightPlan,
  MAX_ORBITS,
  revision,
} from "@/flavors/mission/lib/flight";

import { sitePage } from "@/content/site";
import {
  getExperience,
  getNow,
  getProjects,
  getSiteIdentity,
} from "@/lib/data";
import { pageMetadata } from "@/lib/metadata";
import { loadResumeData } from "@/lib/resume/load";

const page = sitePage("/resume");

export function generateMetadata(): Promise<Metadata> {
  return pageMetadata(page);
}

/** The crew record: the resume as one printable sheet. */
export default async function ResumePage() {
  const [resume, experience, projects, now, site] = await Promise.all([
    loadResumeData(),
    getExperience(),
    getProjects(),
    getNow(),
    getSiteIdentity(),
  ]);
  const flight = flightPlan(experience, projects, new Date());
  const { plan, rev } = revision(now.updatedAt, site.initials);
  const current = flight.phases.findLast((p) => p.b === null);
  const marks: SheetMarks = {
    phases: new Map(flight.phases.map((p) => [p.id, p.code])),
    missions: designations(projects),
    patch: (
      <MissionPatch
        id="sheet-patch"
        name={site.name}
        code={plan}
        state={current ? "inflight" : "nominal"}
        technologies={Math.min(MAX_ORBITS, flight.phases.length)}
        year={Math.floor(flight.t0 / 12)}
        index={0}
        className="size-full"
      />
    ),
    block: [
      { label: "Sheet", value: "8.0 Crew record" },
      { label: "Flight plan", value: plan },
      { label: "Revision", value: rev },
    ],
  };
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
            {
              label: "Selected missions",
              value: `${resume.projects.length} of ${projects.length}`,
            },
            { label: "Format", value: "Print or PDF" },
          ]}
        />
      </div>
      <ResumeDocument {...resume} marks={marks} />
    </Page>
  );
}
