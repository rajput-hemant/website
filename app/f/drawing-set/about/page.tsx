import type { Metadata } from "next";
import { GeneralNotes } from "@/flavors/drawing-set/components/about/bio";
import { ContactTitleBlock } from "@/flavors/drawing-set/components/about/contact-block";
import { EducationSchedule } from "@/flavors/drawing-set/components/about/education-volume";
import { SkillsSchedule } from "@/flavors/drawing-set/components/about/skills-case";
import { SheetHead } from "@/flavors/drawing-set/components/sheet/sheet-head";
import { Page } from "@/flavors/drawing-set/components/site";
import { Container } from "@/flavors/drawing-set/components/ui";
import { sheetFor, sheetTotal } from "@/flavors/drawing-set/content";

import { sitePage } from "@/content/site";
import {
  getChangelog,
  getEducation,
  getProfile,
  getProjects,
  getSkills,
} from "@/lib/data";
import { formatRevision } from "@/lib/format";
import { pageMetadata } from "@/lib/metadata";

const page = sitePage("/about");
const sheet = sheetFor(page.path)?.sheet ?? "04";

export function generateMetadata(): Promise<Metadata> {
  return pageMetadata(page);
}

export default async function AboutPage() {
  const [profile, skills, education, changelog, projects] = await Promise.all([
    getProfile(),
    getSkills(),
    getEducation(),
    getChangelog(),
    getProjects(),
  ]);
  const rev = changelog[0] ? formatRevision(changelog[0].date) : "-";

  const heading =
    "flex items-baseline gap-3 border-b border-line pb-3 font-mono text-mono-xs tracking-[0.08em] text-ink-soft uppercase";

  return (
    <Page>
      <Container className="pb-section">
        <SheetHead
          sheet={sheet}
          kind="General notes and schedules"
          title={page.title}
          note={page.description}
        />

        {/* One sheet: general notes beside education, the skills schedule across, the title block bottom right. */}
        <div className="mt-14 grid grid-cols-1 border border-line-strong md:mt-20 lg:grid-cols-12">
          <section
            aria-labelledby="general-notes"
            className="flex flex-col p-5 sm:p-8 lg:col-span-7 lg:p-10"
          >
            <h2 id="general-notes" className={heading}>
              <span className="text-accent">01</span> General notes
            </h2>
            <div className="mt-8 grid flex-1">
              <GeneralNotes profile={profile} />
            </div>
          </section>
          {education.length > 0 && (
            <section
              aria-labelledby="education"
              className="border-t border-line-strong p-5 sm:p-8 lg:col-span-5 lg:border-t-0 lg:border-l lg:p-10"
            >
              <h2 id="education" className={heading}>
                <span className="text-accent">02</span> Education
              </h2>
              <div className="mt-6">
                <EducationSchedule items={education} />
              </div>
            </section>
          )}
          {skills.length > 0 && (
            <section
              aria-labelledby="skills"
              className="border-t border-line-strong p-5 sm:p-8 lg:col-span-12 lg:p-10"
            >
              <h2 id="skills" className={heading}>
                <span className="text-accent">03</span> Finish schedule: skills
                against drawings
              </h2>
              <div className="mt-6">
                <SkillsSchedule groups={skills} projects={projects} />
              </div>
            </section>
          )}
          <section
            aria-labelledby="contact"
            className="border-t border-line-strong p-5 sm:p-8 lg:col-span-12 lg:p-10"
          >
            <h2 id="contact" className={heading}>
              <span className="text-accent">04</span> Title block and contact
            </h2>
            <div className="mt-6 flex justify-end">
              <ContactTitleBlock
                email={profile.email}
                links={profile.links}
                resumeUrl={profile.resumeUrl}
                sheet={sheet}
                total={sheetTotal}
                rev={rev}
              />
            </div>
          </section>
        </div>
      </Container>
    </Page>
  );
}
