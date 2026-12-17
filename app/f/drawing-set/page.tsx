import type { Metadata } from "next";
import { CurrentRevision } from "@/flavors/drawing-set/components/home/current-revision";
import { ExperienceSummary } from "@/flavors/drawing-set/components/home/experience-summary";
import { Hero } from "@/flavors/drawing-set/components/home/hero";
import { SelectedSheets } from "@/flavors/drawing-set/components/home/selected-sheets";
import {
  drawingNumber,
  lastSheet,
  sheetOf,
} from "@/flavors/drawing-set/components/projects/sheet";
import { Page } from "@/flavors/drawing-set/components/site";
import { Container } from "@/flavors/drawing-set/components/ui";

import { labExperiments } from "@/content/lab";
import {
  getChangelog,
  getExperience,
  getNow,
  getProfile,
  getProjects,
  getQuestions,
  getSiteIdentity,
} from "@/lib/data";
import { formatRevision } from "@/lib/format";
import { pageMetadata } from "@/lib/metadata";

export async function generateMetadata(): Promise<Metadata> {
  const site = await getSiteIdentity();
  return pageMetadata({
    description: site.description,
    path: "/",
  });
}

const FEATURED_COUNT = 3;

const count = (n: number, one: string, many: string) =>
  `${n} ${n === 1 ? one : many}`;

export default async function HomePage() {
  const [profile, now, projects, experience, questions, changelog] =
    await Promise.all([
      getProfile(),
      getNow(),
      getProjects(),
      getExperience(),
      getQuestions({ page: 1, pageSize: 1 }),
      getChangelog(),
    ]);

  const thisYear = new Date().getFullYear();
  // The set's first drawing: the earliest role or project (the register
  // lists drawings from before the first role). The log reaches further back,
  // but a degree start is not building for the web.
  const firstYear = Math.min(
    thisYear,
    ...experience.map((role) => Number(role.startDate.slice(0, 4))),
    ...projects.flatMap((project) =>
      project.year != null ? [project.year] : []
    )
  );
  const featured = projects
    .filter((project) => project.featured)
    .slice(0, FEATURED_COUNT);
  const numberBySlug = new Map(
    projects.map((project) => [
      project.slug,
      drawingNumber(projects, project.slug),
    ])
  );
  const callouts = {
    "/projects": count(projects.length, "sheet", "sheets"),
    "/work": count(experience.length, "role", "roles"),
    "/lab": count(labExperiments.length, "study", "studies"),
    "/about": "General notes",
    "/ask": `${questions.total} answered`,
  };

  return (
    <Page>
      <Hero
        profile={profile}
        firstYear={firstYear}
        thisYear={thisYear}
        sheet={sheetOf("/")}
        total={lastSheet}
        rev={formatRevision(changelog[0]?.date ?? now.updatedAt)}
        callouts={callouts}
      />

      <Container className="grid gap-28 py-section sm:gap-36">
        <ExperienceSummary roles={experience} sheet={sheetOf("/work")} />
        <SelectedSheets
          projects={featured}
          numberBySlug={numberBySlug}
          sheet={sheetOf("/projects")}
        />
        <CurrentRevision
          now={now}
          question={questions.items[0] ?? null}
          sheet={sheetOf("/now")}
        />
      </Container>
    </Page>
  );
}
