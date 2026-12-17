import type { Metadata } from "next";
import Link from "next/link";
import { SectionSign } from "@/flavors/benchlight/components/bench/section-sign";
import { CopyEmail } from "@/flavors/benchlight/components/site/copy-email";
import { Page } from "@/flavors/benchlight/components/site/page";
import { Container } from "@/flavors/benchlight/components/ui/container";
import { ExternalLink } from "@/flavors/benchlight/components/ui/external-link";
import { linkClass } from "@/flavors/benchlight/components/ui/link-class";
import { PageHeader } from "@/flavors/benchlight/components/ui/page-header";
import { RichText } from "@/flavors/benchlight/components/ui/rich-text";
import { SectionHead } from "@/flavors/benchlight/components/ui/section-head";

import { sitePage } from "@/content/site";
import { getEducation, getProfile, getSkills } from "@/lib/data";
import { pageMetadata } from "@/lib/metadata";

const page = sitePage("/about");

export function generateMetadata(): Promise<Metadata> {
  return pageMetadata(page);
}

const years = (start: number | undefined, end: number) =>
  start && start !== end ? `${start} to ${end}` : String(end);

/** The biography: who, the materials worked in (skills), the training, the address. */
export default async function AboutPage() {
  const [profile, skills, education] = await Promise.all([
    getProfile(),
    getSkills(),
    getEducation(),
  ]);
  const total = skills.reduce((sum, group) => sum + group.items.length, 0);

  return (
    <Page>
      <PageHeader
        aside={<SectionSign section="about" className="lg:mt-10" />}
        part="Biography"
        title={page.title}
        lede={page.description}
        meta={[
          { label: "Based in", value: profile.location },
          { label: "Skills", value: total },
          { label: "Groups", value: skills.length },
        ]}
      />

      <Container
        as="section"
        aria-labelledby="back-heading"
        className="mt-section"
      >
        <div className="grid gap-x-12 gap-y-6 border-t border-line-strong pt-6 lg:grid-cols-12">
          <h2 id="back-heading" className="label lg:col-span-3">
            In brief
          </h2>
          <div className="lg:col-span-8 lg:col-start-5">
            <RichText
              value={profile.bio}
              className="max-w-[40ch] text-[clamp(1.375rem,1rem+1.2vw,2.125rem)] leading-[1.25] font-medium tracking-[-0.02em]"
            />
            <p className="mt-8 caption text-lead text-soft">
              {profile.name}, {profile.location}
            </p>
          </div>
        </div>
      </Container>

      {skills.length > 0 ? (
        <Container
          as="section"
          aria-labelledby="shelf-heading"
          className="mt-section"
        >
          <SectionHead
            id="shelf-heading"
            kicker="Materials"
            title="Skills"
            aside={`${total} skills in ${skills.length} groups`}
          />
          <dl className="grid md:grid-cols-[14rem_minmax(0,1fr)] md:gap-x-6">
            {skills.map((group) => (
              <div key={group.id} className="contents">
                <dt className="pt-5 pb-1 text-lead font-medium md:border-b md:border-line md:py-5">
                  {group.title}
                </dt>
                <dd className="flex flex-wrap gap-x-5 gap-y-2 border-b border-line pt-1 pb-5 md:py-5">
                  {group.items.map((item) => (
                    <span key={item} className="text-lead text-soft">
                      {item}
                    </span>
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
          <SectionHead
            id="school-heading"
            kicker="Training"
            title="Education"
          />
          <ol>
            {education.map((entry) => (
              <li
                key={entry.id}
                className="grid gap-x-6 gap-y-1 border-b border-line py-5 sm:grid-cols-[9rem_minmax(0,1fr)_auto]"
              >
                <span className="text-sm text-soft figures">
                  {years(entry.startYear, entry.endYear)}
                </span>
                <span>
                  <b className="block text-lead font-medium">{entry.degree}</b>
                  <span className="text-soft">
                    {entry.institution}, {entry.location}
                  </span>
                </span>
                {entry.score ? (
                  <span className="label sm:text-right">{entry.score}</span>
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
        <SectionHead
          id="reach-heading"
          kicker="Correspondence"
          title="Contact"
        />
        <ul className="grid gap-x-10 gap-y-2 pt-5 sm:grid-cols-2 lg:grid-cols-4">
          <li>
            <a
              href={`mailto:${profile.email}`}
              className={`${linkClass} inline-flex min-h-11 items-center text-lead font-medium [overflow-wrap:anywhere]`}
            >
              {profile.email}
            </a>
            <div>
              <CopyEmail
                email={profile.email}
                className="inline-flex min-h-11 items-center label fine:hover:text-ink"
              />
            </div>
          </li>
          {profile.links.map((link) => (
            <li key={link.url}>
              <ExternalLink
                href={link.url}
                className={`${linkClass} inline-flex min-h-11 items-center text-lead font-medium`}
              >
                {link.label}
              </ExternalLink>
            </li>
          ))}
          <li>
            <Link
              href="/resume"
              className={`${linkClass} inline-flex min-h-11 items-center text-lead font-medium`}
            >
              Resume
            </Link>
          </li>
          <li>
            <Link
              href="/ask"
              className={`${linkClass} inline-flex min-h-11 items-center text-lead font-medium`}
            >
              Ask in public
            </Link>
          </li>
        </ul>
      </Container>
    </Page>
  );
}
