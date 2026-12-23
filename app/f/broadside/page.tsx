import type { Metadata } from "next";
import Link from "next/link";
import { Hero } from "@/flavors/broadside/components/home/hero";
import { RuleHead } from "@/flavors/broadside/components/home/rule-head";
import { TypeIndex } from "@/flavors/broadside/components/index/type-index";
import { Marquee } from "@/flavors/broadside/components/site/marquee";
import { Page } from "@/flavors/broadside/components/site/page";
import { Container } from "@/flavors/broadside/components/ui/container";
import { RoleRow } from "@/flavors/broadside/components/work/role-row";
import { careerLine } from "@/flavors/broadside/lib/career";
import { coverPlate, platesOf } from "@/flavors/broadside/lib/plates";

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
 * Sheet 00, the cover: the name across the full measure, then the selected
 * work set in type with the travelling plate (the same sheet as the index),
 * the engagements, the words in the band, and the letters page.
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
  const featured = catalogue.filter((project) => project.featured);
  const line = careerLine(experience, new Date());
  const words = skills.flatMap((group) => group.items).slice(0, 14);

  return (
    <Page>
      <div className="mx-auto max-w-[110rem] px-gutter">
        <Hero
          profile={profile}
          plates={plates}
          facts={[
            { figure: String(catalogue.length), label: "Projects" },
            { figure: String(experience.length), label: "Roles" },
            { figure: `${line.years}+`, label: "Years" },
          ]}
        />

        <section
          id="work"
          aria-labelledby="work-heading"
          className="mt-section scroll-mt-20"
        >
          <RuleHead
            id="work-heading"
            folio="Sheet 01 · Projects"
            title="Selected work"
            aside={`${featured.length} of ${catalogue.length}`}
            href="/projects"
            action={`All ${catalogue.length} projects`}
          />
          <TypeIndex
            projects={featured}
            catalogue={catalogue}
            plates={plates}
            label="Selected work"
          />
        </section>

        <section
          id="roles"
          aria-labelledby="roles-heading"
          className="mt-section scroll-mt-20"
        >
          <RuleHead
            id="roles-heading"
            folio="Sheet 02 · Experience"
            title="Where I've worked"
            href="/work"
            action="The full playbill"
          />
          <ol>
            {experience.map((role) => (
              <RoleRow key={role.id} role={role} />
            ))}
          </ol>
        </section>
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
