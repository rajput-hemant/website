import type { Metadata } from "next";
import Link from "next/link";
import { Hero } from "@/flavors/broadside/components/home/hero";
import { Marquee } from "@/flavors/broadside/components/site/marquee";
import { Page } from "@/flavors/broadside/components/site/page";
import { SceneSlot } from "@/flavors/broadside/components/site/scene-slot";
import { Container } from "@/flavors/broadside/components/ui/container";
import { actionLinkClass } from "@/flavors/broadside/components/ui/link-class";
import { SectionHead } from "@/flavors/broadside/components/ui/section-head";
import { ProjectRow } from "@/flavors/broadside/components/work/project-row";
import { RoleRow } from "@/flavors/broadside/components/work/role-row";
import { careerLine } from "@/flavors/broadside/lib/career";
import { COVER, coverPlate, platesOf } from "@/flavors/broadside/lib/plates";

import {
  getExperience,
  getProfile,
  getProjects,
  getSiteIdentity,
  getSkills,
} from "@/lib/data";
import { orderProjectsForCatalog } from "@/lib/data/project-order";
import { pageMetadata } from "@/lib/metadata";

export async function generateMetadata(): Promise<Metadata> {
  const site = await getSiteIdentity();
  return pageMetadata({
    description: site.description,
    path: "/",
  });
}

/**
 * The cover: the name as large as it goes beside the sheet, the roles, then
 * the selected work. The sheet stays beside the lists on wide screens and
 * prints whichever project you point at.
 */
export default async function HomePage() {
  const [profile, experience, projects, skills] = await Promise.all([
    getProfile(),
    getExperience(),
    getProjects(),
    getSkills(),
  ]);
  const catalogue = orderProjectsForCatalog(projects);
  const plates = platesOf(
    coverPlate(profile.name, profile.location),
    catalogue
  );
  const featured = catalogue
    .map((project, index) => ({ project, index }))
    .filter(({ project }) => project.featured);
  const line = careerLine(experience, new Date());
  const words = skills.flatMap((group) => group.items).slice(0, 14);

  return (
    <Page>
      <div className="relative mx-auto max-w-[110rem] px-gutter lg:grid lg:grid-cols-12 lg:gap-x-10">
        <div className="lg:col-span-7 lg:col-start-1 lg:row-start-1">
          <Hero
            profile={profile}
            facts={[
              { figure: String(catalogue.length), label: "Projects" },
              { figure: String(experience.length), label: "Roles" },
              { figure: `${line.years}+`, label: "Years" },
            ]}
          />
        </div>
        <div className="my-12 lg:col-span-5 lg:col-start-8 lg:row-span-2 lg:row-start-1 lg:my-0">
          <SceneSlot
            route="home"
            lit={COVER}
            plates={plates}
            className="aspect-[4/5] w-full lg:sticky lg:top-20 lg:aspect-auto lg:h-[min(48rem,calc(100svh-6rem))]"
          />
        </div>
        <div className="lg:col-span-7 lg:col-start-1 lg:row-start-2">
          <section
            id="roles"
            aria-labelledby="roles-heading"
            className="mt-section scroll-mt-20"
          >
            <SectionHead
              id="roles-heading"
              n="Nº 02 / Experience"
              title="Where I've worked"
              action={
                <Link href="/work" className={actionLinkClass}>
                  The full record
                </Link>
              }
            />
            <ol>
              {experience.map((role) => (
                <RoleRow key={role.id} role={role} />
              ))}
            </ol>
          </section>

          <section
            id="work"
            aria-labelledby="work-heading"
            className="mt-section scroll-mt-20"
          >
            <SectionHead
              id="work-heading"
              n="Nº 01 / Projects"
              title="Selected work"
              aside={`${featured.length} of ${catalogue.length}`}
              action={
                <Link href="/projects" className={actionLinkClass}>
                  All {catalogue.length} projects
                </Link>
              }
            />
            <ol>
              {featured.map(({ project, index }) => (
                <ProjectRow key={project.id} project={project} index={index} />
              ))}
            </ol>
          </section>
        </div>
      </div>

      <div className="mt-section">
        <Marquee words={words} />
      </div>

      <Container
        as="section"
        aria-labelledby="ask-heading"
        className="mt-section"
      >
        <p className="mb-4 meta">Nº 06 / Ask</p>
        <h2 id="ask-heading" className="text-display">
          <Link
            href="/ask"
            data-cursor="Ask"
            className="group inline-block underline decoration-signal-ink decoration-[0.06em] underline-offset-[0.14em] transition-colors duration-(--duration-ui) fine:hover:decoration-signal"
          >
            Ask me <em>anything</em>
            <span
              aria-hidden
              className="ml-[0.15em] inline-block transition-transform duration-300 ease-out fine:group-hover:translate-x-2"
            >
              →
            </span>
          </Link>
        </h2>
        <p className="mt-6 max-w-[44ch] text-lead text-soft">
          Questions are public once I have read them, and so are the answers.
        </p>
      </Container>
    </Page>
  );
}
