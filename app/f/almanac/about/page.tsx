import type { Metadata } from "next";
import Link from "next/link";
import { CopyEmail } from "@/flavors/almanac/components/site/copy-email";
import { Page } from "@/flavors/almanac/components/site/page";
import { Container } from "@/flavors/almanac/components/ui/container";
import { ExternalLink } from "@/flavors/almanac/components/ui/external-link";
import { actionLinkClass } from "@/flavors/almanac/components/ui/link-class";
import { PageHeader } from "@/flavors/almanac/components/ui/page-header";
import { RichText } from "@/flavors/almanac/components/ui/rich-text";
import { SectionHead } from "@/flavors/almanac/components/ui/section-head";
import { pad2 } from "@/flavors/almanac/lib/almanac";

import { sitePage } from "@/content/site";
import { getEducation, getProfile, getSkills } from "@/lib/data";
import { pageMetadata } from "@/lib/metadata";

const page = sitePage("/about");

export function generateMetadata(): Promise<Metadata> {
  return pageMetadata(page);
}

const years = (start: number | undefined, end: number) =>
  start && start !== end ? `${start} to ${end}` : String(end);

/** The observer: the account in their own words, the instruments (skills), the training and the station. */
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
        href="/about"
        title={page.title}
        lede={page.description}
        meta={[
          { label: "Station", value: profile.location },
          { label: "Instruments", value: `${total} in ${skills.length} cases` },
          { label: "Training", value: `${education.length} entries` },
        ]}
      />

      <Container
        as="section"
        aria-labelledby="account-heading"
        className="mt-section"
      >
        <div className="grid gap-x-14 gap-y-6 lg:grid-cols-12">
          <h2 id="account-heading" className="rule-double caps lg:col-span-3">
            The observer&rsquo;s account
          </h2>
          <div className="lg:col-span-8 lg:col-start-5">
            <RichText
              value={profile.bio}
              className="max-w-[44ch] text-[clamp(1.5rem,1.1rem+1.2vw,2.25rem)] leading-[1.28] first-letter:float-left first-letter:mr-2 first-letter:text-[3.4em] first-letter:leading-[0.8] first-letter:text-accent"
            />
            <p className="mt-8 italic-serif text-[1.25rem] text-soft">
              {profile.name}, at {profile.location}
            </p>
          </div>
        </div>
      </Container>

      {skills.length > 0 ? (
        <Container
          as="section"
          aria-labelledby="instruments-heading"
          className="mt-section"
        >
          <SectionHead
            id="instruments-heading"
            kicker="Instruments of the observatory"
            title="Skills"
            aside={`${total} instruments, ${skills.length} cases`}
          />
          <dl className="grid md:grid-cols-[16rem_minmax(0,1fr)] md:gap-x-8">
            {skills.map((group, i) => (
              <div key={group.id} className="contents">
                <dt className="flex items-baseline gap-3 pt-5 pb-1 text-lead md:border-b md:border-line md:py-4">
                  <span aria-hidden className="mono text-faint">
                    {pad2(i + 1)}
                  </span>
                  {group.title}
                </dt>
                <dd className="flex flex-wrap gap-x-5 gap-y-1 border-b border-line pt-1 pb-5 md:py-4">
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
          aria-labelledby="training-heading"
          className="mt-section"
        >
          <SectionHead
            id="training-heading"
            kicker="Where the observer trained"
            title="Education"
          />
          <ol>
            {education.map((entry) => (
              <li
                key={entry.id}
                className="grid gap-x-8 gap-y-1 border-b border-line py-5 sm:grid-cols-[10rem_minmax(0,1fr)_auto]"
              >
                <span className="text-lead figures">
                  {years(entry.startYear, entry.endYear)}
                </span>
                <span>
                  <b className="block text-lead font-normal">{entry.degree}</b>
                  <span className="italic-serif text-soft">
                    {entry.institution}, {entry.location}
                  </span>
                </span>
                {entry.score ? (
                  <span className="mono text-faint sm:text-right">
                    {entry.score}
                  </span>
                ) : null}
              </li>
            ))}
          </ol>
        </Container>
      ) : null}

      <Container
        as="section"
        aria-labelledby="station-heading"
        className="mt-section"
      >
        <SectionHead
          id="station-heading"
          kicker="Write to the station"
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
                className="inline-flex min-h-11 items-center caps fine:hover:text-ink"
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
              The abstract (resume)
            </Link>
          </li>
          <li>
            <Link href="/ask" className={actionLinkClass}>
              Write a letter in public
            </Link>
          </li>
        </ul>
      </Container>
    </Page>
  );
}
