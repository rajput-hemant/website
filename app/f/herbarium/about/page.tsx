import type { Metadata } from "next";
import Link from "next/link";
import { CopyEmail } from "@/flavors/herbarium/components/site/copy-email";
import { Page } from "@/flavors/herbarium/components/site/page";
import { Container } from "@/flavors/herbarium/components/ui/container";
import { ExternalLink } from "@/flavors/herbarium/components/ui/external-link";
import { actionLinkClass } from "@/flavors/herbarium/components/ui/link-class";
import { PageHeader } from "@/flavors/herbarium/components/ui/page-header";
import { RichText } from "@/flavors/herbarium/components/ui/rich-text";
import { SectionHead } from "@/flavors/herbarium/components/ui/section-head";
import { floraOf } from "@/flavors/herbarium/lib/herbarium";

import { sitePage } from "@/content/site";
import {
  getEducation,
  getProfile,
  getSiteIdentity,
  getSkills,
} from "@/lib/data";
import { pageMetadata } from "@/lib/metadata";

const page = sitePage("/about");

export function generateMetadata(): Promise<Metadata> {
  return pageMetadata(page);
}

const years = (start: number | undefined, end: number) =>
  start && start !== end ? `${start} to ${end}` : String(end);

/** The collector: the bio as a field note, the kit (skills), the schooling and the address for correspondence. */
export default async function AboutPage() {
  const site = await getSiteIdentity();
  const [profile, skills, education] = await Promise.all([
    getProfile(),
    getSkills(),
    getEducation(),
  ]);
  const total = skills.reduce((sum, group) => sum + group.items.length, 0);

  return (
    <Page>
      <PageHeader
        label="The collector"
        title={page.title}
        lede={page.description}
        meta={[
          { label: "Locality", value: profile.location },
          { label: "Herbarium code", value: site.initials },
          { label: "Kit", value: `${total} skills in ${skills.length} groups` },
        ]}
      />

      <Container
        as="section"
        aria-labelledby="note-heading"
        className="mt-section"
      >
        <div className="sheet grid gap-x-10 gap-y-6 px-[clamp(1.25rem,0.6rem+3vw,4rem)] py-[clamp(1.5rem,1rem+3vw,3.5rem)] lg:grid-cols-12">
          <div className="lg:col-span-3">
            <h2 id="note-heading" className="label">
              Field note
            </h2>
            <p className="mt-3 label">{floraOf(profile.location)}</p>
          </div>
          <div className="lg:col-span-8 lg:col-start-5">
            <RichText
              value={profile.bio}
              className="max-w-[44ch] text-[clamp(1.375rem,1rem+1.2vw,2.125rem)] leading-[1.3]"
            />
            <p className="mt-8 binomial text-lead text-soft">
              {profile.name}, {profile.location}
            </p>
          </div>
        </div>
      </Container>

      {skills.length > 0 ? (
        <Container
          as="section"
          aria-labelledby="kit-heading"
          className="mt-section"
        >
          <SectionHead
            id="kit-heading"
            kicker="The collecting kit"
            title="Skills"
            aside={`${total} skills, ${skills.length} groups`}
          />
          <dl className="grid md:grid-cols-[14rem_minmax(0,1fr)] md:gap-x-6">
            {skills.map((group) => (
              <div key={group.id} className="contents">
                <dt className="pt-5 pb-1 text-lead md:border-b md:border-line md:py-5">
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
            kicker="Where the training was done"
            title="Education"
          />
          <ol>
            {education.map((entry) => (
              <li
                key={entry.id}
                className="grid gap-x-6 gap-y-1 border-b border-line py-5 sm:grid-cols-[9rem_minmax(0,1fr)_auto]"
              >
                <span className="label text-ink! figures">
                  {years(entry.startYear, entry.endYear)}
                </span>
                <span>
                  <span className="block text-lead">{entry.degree}</span>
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
        aria-labelledby="write-heading"
        className="mt-section"
      >
        <SectionHead
          id="write-heading"
          kicker="Correspondence"
          title="Contact"
        />
        <ul className="grid gap-x-10 gap-y-2 pt-5 sm:grid-cols-2 lg:grid-cols-4">
          <li>
            <a
              href={`mailto:${profile.email}`}
              className={`${actionLinkClass} break-all`}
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
                className="inline-flex min-h-11 items-center text-lead"
              >
                {link.label}
              </ExternalLink>
            </li>
          ))}
          <li>
            <Link href="/resume" className={actionLinkClass}>
              Curriculum vitae
            </Link>
          </li>
          <li>
            <Link href="/ask" className={actionLinkClass}>
              Write in public
            </Link>
          </li>
        </ul>
      </Container>
    </Page>
  );
}
