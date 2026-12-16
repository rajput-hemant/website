import type { Metadata } from "next";
import Link from "next/link";
import { CopyEmail } from "@/flavors/kiln/components/site/copy-email";
import { Page } from "@/flavors/kiln/components/site/page";
import { Container } from "@/flavors/kiln/components/ui/container";
import { ExternalLink } from "@/flavors/kiln/components/ui/external-link";
import { linkClass } from "@/flavors/kiln/components/ui/link-class";
import { PageHeader } from "@/flavors/kiln/components/ui/page-header";
import { RichText } from "@/flavors/kiln/components/ui/rich-text";
import { SectionHead } from "@/flavors/kiln/components/ui/section-head";
import { roomOf } from "@/flavors/kiln/content";

import { sitePage } from "@/content/site";
import { getEducation, getProfile, getSkills } from "@/lib/data";
import { pageMetadata } from "@/lib/metadata";

const page = sitePage("/about");

export function generateMetadata(): Promise<Metadata> {
  return pageMetadata(page);
}

const years = (start: number | undefined, end: number) =>
  start && start !== end ? `${start} to ${end}` : String(end);

/** The studio: the maker's statement, the materials on the shelves (skills), the training, and how to commission work. */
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
        room={roomOf("/about")}
        title={page.title}
        lede={page.description}
        meta={[
          { label: "Studio", value: profile.location },
          { label: "Materials", value: total },
          { label: "Shelves", value: skills.length },
        ]}
      />

      <Container
        as="section"
        aria-labelledby="back-heading"
        className="mt-section"
      >
        <div className="tile px-[clamp(1.25rem,0.6rem+3vw,4rem)] pt-7 pb-[clamp(2rem,1rem+3vw,4rem)]">
          <h2 id="back-heading" className="label">
            The maker&apos;s statement
          </h2>
          <RichText
            value={profile.bio}
            className="mt-5 max-w-[46ch] font-display text-[clamp(1.5rem,1rem+1.4vw,2.375rem)] leading-[1.22]"
          />
          <p className="mt-8 folio-italic text-[1.25rem] text-soft">
            {profile.name}, {profile.location}
          </p>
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
            kicker="Skills, as the materials on the shelves"
            title={
              <>
                Materials <em>to hand</em>
              </>
            }
            aside={`${total} materials on ${skills.length} shelves`}
          />
          <dl className="grid md:grid-cols-[14rem_minmax(0,1fr)] md:gap-x-6">
            {skills.map((group) => (
              <div key={group.id} className="contents">
                <dt className="pt-5 pb-1 font-display text-[1.5rem] leading-tight font-semibold md:border-b md:border-line md:py-5">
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
            kicker="Education"
            title={
              <>
                Where the hands were <em>trained</em>
              </>
            }
          />
          <ol>
            {education.map((entry) => (
              <li
                key={entry.id}
                className="grid gap-x-6 gap-y-1 border-b border-line py-5 sm:grid-cols-[9rem_minmax(0,1fr)_auto]"
              >
                <span className="label text-label-lg text-ink! figures">
                  {years(entry.startYear, entry.endYear)}
                </span>
                <span>
                  <b className="block font-display text-[1.5rem] leading-tight font-semibold">
                    {entry.degree}
                  </b>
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
          kicker="Contact"
          title={
            <>
              Commissions and <em>correspondence</em>
            </>
          }
        />
        <div className="grid gap-8 pt-6 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-end">
          <div>
            <a
              href={`mailto:${profile.email}`}
              className={`${linkClass} font-display text-h2 [overflow-wrap:anywhere]`}
            >
              {profile.email}
            </a>
            <div>
              <CopyEmail
                email={profile.email}
                className="inline-flex min-h-11 items-center label fine:hover:text-ink"
              />
            </div>
          </div>
          <ul className="flex flex-wrap gap-x-7 gap-y-1">
            {profile.links.map((link) => (
              <li key={link.url}>
                <ExternalLink
                  href={link.url}
                  className="inline-flex min-h-11 items-center font-medium"
                >
                  {link.label}
                </ExternalLink>
              </li>
            ))}
            <li>
              <Link
                href="/resume"
                className={`${linkClass} inline-flex min-h-11 items-center font-medium`}
              >
                The curriculum
              </Link>
            </li>
            <li>
              <Link
                href="/ask"
                className={`${linkClass} inline-flex min-h-11 items-center font-medium`}
              >
                Ask in public
              </Link>
            </li>
          </ul>
        </div>
      </Container>
    </Page>
  );
}
