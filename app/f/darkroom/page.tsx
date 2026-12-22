import type { Metadata } from "next";
import Link from "next/link";
import { BenchNote, Hero } from "@/flavors/darkroom/components/home/hero";
import { Sink } from "@/flavors/darkroom/components/home/sink";
import { FilmRoll } from "@/flavors/darkroom/components/roll/film-roll";
import { ContactSheet } from "@/flavors/darkroom/components/sheet/contact-sheet";
import { FrameList } from "@/flavors/darkroom/components/sheet/selects";
import { Page } from "@/flavors/darkroom/components/site/page";
import { StripHead } from "@/flavors/darkroom/components/site/strip-head";
import { Container } from "@/flavors/darkroom/components/ui/container";
import { actionLinkClass } from "@/flavors/darkroom/components/ui/link-class";
import {
  contactSheet,
  development,
  filmRoll,
  ROLL,
  rollStrip,
} from "@/flavors/darkroom/lib/roll";

import {
  getExperience,
  getProfile,
  getProjects,
  getSiteIdentity,
  getSkills,
} from "@/lib/data";
import { orderProjectsForCatalog } from "@/lib/data/project-order";
import type { ProjectStatus } from "@/lib/data/types";
import { pageMetadata } from "@/lib/metadata";

/** The status words printed above the sheet. */
const LEGEND: ProjectStatus[] = ["maintained", "wip", "archived"];

export async function generateMetadata(): Promise<Metadata> {
  const site = await getSiteIdentity();
  return pageMetadata({
    description: site.description,
    path: "/",
  });
}

/** The bench label, the sink of three baths, the roll in the gate, then the whole sheet with its selects. */
export default async function HomePage() {
  const [profile, experience, projects, skills] = await Promise.all([
    getProfile(),
    getExperience(),
    getProjects(),
    getSkills(),
  ]);
  const today = new Date();
  const frames = contactSheet(orderProjectsForCatalog(projects));
  const selects = frames.filter((frame) => frame.select);
  const strip = rollStrip(projects, experience, today);
  const current = experience.find((role) => !role.endDate);

  const roles = filmRoll(experience, today);

  return (
    <Page>
      <Hero profile={profile} stack={skills[0]?.items.slice(0, 5) ?? []} />

      <Sink frames={frames} roles={roles} />

      <BenchNote profile={profile} current={current} strip={strip} />

      <Container
        as="section"
        aria-labelledby="roll-heading"
        className="mt-section"
      >
        <StripHead
          id="roll-heading"
          step={`Roll ${ROLL} / In the gate`}
          title="Experience"
          note={`${experience.length} roles, oldest first`}
          action={
            <Link href="/work" className={actionLinkClass}>
              The whole roll
            </Link>
          }
        />
        <FilmRoll
          frames={roles}
          hrefFor={(id) => `/work#${id}`}
          className="mt-6"
        />
      </Container>

      <Container
        as="section"
        id="sheet"
        aria-labelledby="sheet-heading"
        className="mt-section scroll-mt-6"
      >
        <StripHead
          id="sheet-heading"
          step={`Roll ${ROLL} / Contact, grade 2`}
          title="Contact sheet"
          note={`${frames.length} frames, ${selects.length} marked`}
          action={
            <Link href="/projects" className={actionLinkClass}>
              Under the loupe
            </Link>
          }
        />
        <p className="flex flex-wrap gap-x-7 gap-y-2 pt-3.5 pb-8 edge">
          {LEGEND.map((status) => (
            <span key={status}>
              <b className="text-ink">{development[status].word}</b>{" "}
              {development[status].meaning.toLowerCase()}
            </span>
          ))}
        </p>
        <ContactSheet frames={frames} />
        <FrameList frames={selects} label="Marked frames" className="mt-16" />
      </Container>
    </Page>
  );
}
