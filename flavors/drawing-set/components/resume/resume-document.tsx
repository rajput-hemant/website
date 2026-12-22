import { Container, ExternalLink } from "@/flavors/drawing-set/components/ui";
import { sheetFor } from "@/flavors/drawing-set/content";
import { cn } from "@/flavors/drawing-set/lib/utils";

import type {
  Education,
  Experience,
  Profile,
  Project,
  SkillGroup,
} from "@/lib/data/types";
import { hostedResumeLabel } from "@/lib/resume/hosted-resume";

import { PrintButton } from "./print-button";
import { ResumeEducation } from "./resume-education";
import { ResumeExperience } from "./resume-experience";
import { ResumeHeader } from "./resume-header";
import { ResumeProjects } from "./resume-projects";
import { ResumeSection } from "./resume-section";
import { ResumeSkills } from "./resume-skills";
import styles from "./resume.module.css";

const resumeSheet = sheetFor("/resume")?.sheet ?? "07";

export type ResumeDocumentProps = {
  profile: Profile;
  experience: Experience[];
  projects: Project[];
  skills: SkillGroup[];
  education: Education[];
};

/**
 * Sheet A4: the printable one-sheet, always in whiteprint (diazo) colours on
 * screen regardless of the site's own theme, pure black on white in print
 * (resume.module.css). The sheet's outer edges sit on the site column, in
 * line with the header; on phones it drops the sheet chrome so text runs
 * full width.
 */
export function ResumeDocument({
  profile,
  experience,
  projects,
  skills,
  education,
}: ResumeDocumentProps) {
  return (
    <Container className={styles.page} style={{ colorScheme: "light" }}>
      <div
        data-print="hide"
        className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 pt-10 pb-6 sm:pt-14"
      >
        <p className="font-mono text-mono-xs tracking-[0.08em] text-ink-soft uppercase">
          <span className="text-ink">Sheet {resumeSheet}</span>
          <span aria-hidden className="mx-2 text-ink-faint">
            /
          </span>
          Resume at print scale
          <span className="ml-3 text-ink-faint">
            1:1 on A4 or Letter, two pages
          </span>
        </p>
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
          {profile.resumeUrl && (
            <ExternalLink
              href={profile.resumeUrl}
              className="text-sm text-ink-soft transition-colors duration-(--duration-ui) fine:hover:text-ink"
            >
              {`Also on ${hostedResumeLabel(profile.resumeUrl)}`}
            </ExternalLink>
          )}
          <PrintButton />
        </div>
      </div>
      <article
        data-scene-section
        className={cn(
          styles.sheet,
          "space-y-8 pt-4 pb-4 sm:border sm:border-line sm:bg-sheet sm:px-10 sm:py-11 sm:shadow-lift print:space-y-6"
        )}
      >
        <ResumeHeader profile={profile} />
        {experience.length > 0 && (
          <ResumeSection
            id="experience"
            title="Experience"
            weight={experience.length}
          >
            <ResumeExperience roles={experience} />
          </ResumeSection>
        )}
        {projects.length > 0 && (
          <ResumeSection
            id="projects"
            title="Projects"
            weight={projects.length}
            className={styles.keep}
          >
            <ResumeProjects projects={projects} />
          </ResumeSection>
        )}
        {skills.length > 0 && (
          <ResumeSection
            id="skills"
            title="Skills"
            weight={skills.length}
            className={styles.keep}
          >
            <ResumeSkills groups={skills} />
          </ResumeSection>
        )}
        {education.length > 0 && (
          <ResumeSection
            id="education"
            title="Education"
            weight={education.length}
            className={styles.keep}
          >
            <ResumeEducation entries={education} />
          </ResumeSection>
        )}
        {profile.resumeNote && (
          <p className="border-t border-line pt-6 text-sm text-ink-faint">
            {profile.resumeNote}
          </p>
        )}
      </article>
    </Container>
  );
}
