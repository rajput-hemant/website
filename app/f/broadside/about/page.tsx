import type { Metadata } from "next";
import Link from "next/link";
import { CopyEmail } from "@/flavors/broadside/components/site/copy-email";
import { Page } from "@/flavors/broadside/components/site/page";
import { SceneSlot } from "@/flavors/broadside/components/site/scene-slot";
import { Container } from "@/flavors/broadside/components/ui/container";
import { ExternalLink } from "@/flavors/broadside/components/ui/external-link";
import { actionLinkClass } from "@/flavors/broadside/components/ui/link-class";
import { PageHeader } from "@/flavors/broadside/components/ui/page-header";
import { RichText } from "@/flavors/broadside/components/ui/rich-text";
import { SectionHead } from "@/flavors/broadside/components/ui/section-head";
import { COVER, coverPlate, platesOf } from "@/flavors/broadside/lib/plates";

import { sitePage } from "@/content/site";
import { getEducation, getProfile, getProjects, getSkills } from "@/lib/data";
import { orderProjectsForCatalog } from "@/lib/data/project-order";
import { pageMetadata } from "@/lib/metadata";

const page = sitePage("/about");

export function generateMetadata(): Promise<Metadata> {
  return pageMetadata(page);
}

const years = (start: number | undefined, end: number) =>
  start && start !== end ? `${start} to ${end}` : String(end);

/** The bio set large, the skills as a typographic index, the schooling, the address. */
export default async function AboutPage() {
  const [profile, skills, education, projects] = await Promise.all([
    getProfile(),
    getSkills(),
    getEducation(),
    getProjects(),
  ]);
  const total = skills.reduce((sum, group) => sum + group.items.length, 0);
  const plates = platesOf(
    coverPlate(profile.name, profile.location),
    orderProjectsForCatalog(projects)
  );

  return (
    <Page>
      <PageHeader
        n="04"
        kicker="About"
        title={page.title}
        lede={page.description}
        meta={[
          { label: "Based in", value: profile.location },
          { label: "Tools", value: `${total} skills` },
          { label: "Groups", value: String(skills.length) },
        ]}
        side={
          <SceneSlot
            route="about"
            lit={COVER}
            plates={plates}
            className="mx-auto aspect-[4/5] w-full max-w-[34rem] lg:h-[min(40rem,calc(100svh-9rem))] lg:max-w-none"
          />
        }
      />

      <Container
        as="section"
        aria-labelledby="bio-heading"
        className="mt-section"
      >
        <h2 id="bio-heading" className="meta">
          The short version
        </h2>
        <RichText
          value={profile.bio}
          className="mt-6 max-w-[30ch] text-[clamp(1.75rem,1rem+3.2vw,4.25rem)] leading-[1.08] font-semibold tracking-[-0.03em] [&_p+p]:mt-6"
        />
        <p className="mt-8 serif text-[clamp(1.25rem,1rem+0.8vw,1.75rem)] text-soft">
          {profile.name}, {profile.location}
        </p>
      </Container>

      {skills.length > 0 ? (
        <Container
          as="section"
          aria-labelledby="skills-heading"
          className="mt-section"
        >
          <SectionHead
            id="skills-heading"
            n="Tools"
            title="Skills"
            aside={`${total} tools, ${skills.length} groups`}
          />
          <dl>
            {skills.map((group) => (
              <div
                key={group.id}
                className="grid gap-x-8 gap-y-3 border-b border-line-strong py-6 md:grid-cols-[14rem_minmax(0,1fr)]"
              >
                <dt className="pt-2 meta">{group.title}</dt>
                <dd className="flex flex-wrap gap-x-5 gap-y-1 font-display text-h3 leading-[1.05] font-extrabold tracking-[-0.03em]">
                  {group.items.map((item) => (
                    <span key={item}>{item}</span>
                  ))}
                </dd>
              </div>
            ))}
          </dl>
        </Container>
      ) : null}

      {education.length > 0 ? (
        <Container
          as="section"
          aria-labelledby="school-heading"
          className="mt-section"
        >
          <SectionHead id="school-heading" n="Schooling" title="Education" />
          <ol>
            {education.map((entry) => (
              <li
                key={entry.id}
                className="grid gap-x-6 gap-y-1 border-b border-line-strong py-5 sm:grid-cols-[10rem_minmax(0,1fr)_auto]"
              >
                <span className="meta text-ink!">
                  {years(entry.startYear, entry.endYear)}
                </span>
                <span>
                  <b className="block text-lead font-semibold">
                    {entry.degree}
                  </b>
                  <span className="text-soft">
                    {entry.institution}, {entry.location}
                  </span>
                </span>
                {entry.score ? (
                  <span className="meta sm:text-right">{entry.score}</span>
                ) : null}
              </li>
            ))}
          </ol>
        </Container>
      ) : null}

      <Container
        as="section"
        aria-labelledby="reach-heading"
        className="mt-section"
      >
        <SectionHead id="reach-heading" n="Elsewhere" title="Contact" />
        <ul className="grid gap-x-10 gap-y-2 pt-5 sm:grid-cols-2 lg:grid-cols-4">
          <li>
            <a
              href={`mailto:${profile.email}`}
              className={`${actionLinkClass} text-lead break-all`}
            >
              {profile.email}
            </a>
            <div>
              <CopyEmail
                email={profile.email}
                className="inline-flex min-h-11 items-center meta fine:hover:text-ink"
              />
            </div>
          </li>
          {profile.links.map((link) => (
            <li key={link.url}>
              <ExternalLink
                href={link.url}
                className="inline-flex min-h-11 items-center text-lead font-semibold"
              >
                {link.label}
              </ExternalLink>
            </li>
          ))}
          <li>
            <Link href="/resume" className={`${actionLinkClass} text-lead`}>
              The resume
            </Link>
          </li>
          <li>
            <Link href="/ask" className={`${actionLinkClass} text-lead`}>
              Ask in public
            </Link>
          </li>
        </ul>
      </Container>
    </Page>
  );
}
