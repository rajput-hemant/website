import type { Metadata } from "next";
import { SheetHead } from "@/flavors/drawing-set/components/sheet/sheet-head";
import { Page, SceneSlot } from "@/flavors/drawing-set/components/site";
import { SceneView } from "@/flavors/drawing-set/components/site/scene-view";
import { YearScalePoster } from "@/flavors/drawing-set/components/site/view-posters";
import { ArrowLink, Container } from "@/flavors/drawing-set/components/ui";
import { ExperienceTimeline } from "@/flavors/drawing-set/components/work/experience-timeline";
import { RolesElevation } from "@/flavors/drawing-set/components/work/roles-elevation";
import {
  YearRail,
  type YearMark,
} from "@/flavors/drawing-set/components/work/year-rail";
import { pageLede, sheetFor } from "@/flavors/drawing-set/content";
import { workPageMeta } from "@/flavors/drawing-set/lib/work-page-meta";

import { experiencePage } from "@/content/site";
import { getExperience } from "@/lib/data";
import { pageMetadata } from "@/lib/metadata";

const page = experiencePage;
const sheet = sheetFor(page.path)?.sheet ?? "02";

export function generateMetadata(): Promise<Metadata> {
  return pageMetadata(page);
}

function yearMarks(roles: { id: string; startDate: string }[]): YearMark[] {
  const seen = new Set<string>();
  const marks: YearMark[] = [];
  for (const role of roles) {
    const year = role.startDate.slice(0, 4);
    if (seen.has(year)) continue;
    seen.add(year);
    marks.push({ year, targetId: role.id });
  }
  return marks;
}

export default async function WorkPage() {
  const experience = await getExperience();
  const marks = yearMarks(experience);
  const meta = workPageMeta(experience);

  return (
    <Page>
      <Container>
        <SheetHead
          kind="Chain dimension"
          sheet={sheet}
          title={page.title}
          note={pageLede(page.path, page.description)}
          facts={meta}
        />

        <RolesElevation roles={experience} />

        <SceneSlot route="work" size="band" />

        <div className="lg:grid lg:grid-cols-[5rem_1fr] lg:gap-10">
          {marks.length > 1 && (
            <div className="hidden lg:block">
              <YearRail years={marks}>
                <SceneView
                  id="year-scale"
                  className="pointer-events-none absolute inset-y-0 right-0 w-5"
                  poster={<YearScalePoster years={marks.length} />}
                />
              </YearRail>
            </div>
          )}
          <section aria-label="Roles, newest first">
            <ExperienceTimeline id="roles" roles={experience} />
          </section>
        </div>

        <p className="mt-section border-t border-line pt-8 text-ink-soft">
          Skills and education live on the{" "}
          <ArrowLink href="/about">About page</ArrowLink>.
        </p>
      </Container>
    </Page>
  );
}
