import type { Metadata } from "next";
import Link from "next/link";
import { Bench } from "@/flavors/lens/components/bench/bench";
import { CopyEmail } from "@/flavors/lens/components/site/copy-email";
import { Page } from "@/flavors/lens/components/site/page";
import { Container } from "@/flavors/lens/components/ui/container";
import { ExternalLink } from "@/flavors/lens/components/ui/external-link";
import { actionLinkClass } from "@/flavors/lens/components/ui/link-class";
import { PageHeader } from "@/flavors/lens/components/ui/page-header";
import { Ray } from "@/flavors/lens/components/ui/ray";
import { RichText } from "@/flavors/lens/components/ui/rich-text";
import { SectionHead } from "@/flavors/lens/components/ui/section-head";
import { pad2 } from "@/flavors/lens/lib/optics";
import { pageView } from "@/flavors/lens/lib/views";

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

/** The colophon: the bio, the tools (skills), the schooling, the address. */
export default async function AboutPage() {
  const [site, profile, skills, education] = await Promise.all([
    getSiteIdentity(),
    getProfile(),
    getSkills(),
    getEducation(),
  ]);
  const total = skills.reduce((sum, group) => sum + group.items.length, 0);

  return (
    <Page>
      <PageHeader
        plate="04"
        kicker="Colophon"
        title={page.title}
        lede={page.description}
        meta={[
          { label: "Based in", value: profile.location },
          { label: "Tools", value: `${total} skills` },
          { label: "Groups", value: String(skills.length) },
        ]}
        bench={
          <Bench
            route="about"
            className="size-full"
            plate={pageView({
              id: "about",
              kicker: "Plate 04 · Colophon",
              title: site.shortName,
              left: profile.location,
              right: `${total} tools`,
            })}
          />
        }
      />

      <Container
        as="section"
        aria-labelledby="bio-heading"
        className="mt-section grid gap-x-16 gap-y-6 lg:grid-cols-12"
      >
        <h2 id="bio-heading" className="micro lg:col-span-3">
          In my own words
        </h2>
        <div className="lg:col-span-8 lg:col-start-5">
          <RichText
            value={profile.bio}
            className="max-w-[40ch] text-[clamp(1.5rem,1rem+1.3vw,2.25rem)] leading-[1.25] font-light tracking-[-0.025em]"
          />
          <p className="mt-8 micro">
            {profile.name}, {profile.location}
          </p>
        </div>
      </Container>

      {skills.length > 0 ? (
        <Container
          as="section"
          aria-labelledby="tools-heading"
          className="mt-section"
        >
          <SectionHead
            id="tools-heading"
            kicker="On the bench"
            title="Tools"
            aside={`${total} tools in ${skills.length} groups`}
          />
          <dl className="grid md:grid-cols-[16rem_minmax(0,1fr)] md:gap-x-6">
            {skills.map((group, i) => (
              <div key={group.id} className="contents">
                <dt className="flex items-baseline gap-4 pt-5 pb-1 md:border-b md:border-line md:py-5">
                  <span aria-hidden className="micro">
                    {pad2(i + 1)}
                  </span>
                  <span className="text-lead">{group.title}</span>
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
            kicker="Where I learned"
            title="Education"
          />
          <ol>
            {education.map((entry) => (
              <li
                key={entry.id}
                className="grid gap-x-6 gap-y-1 border-b border-line py-5 sm:grid-cols-[9rem_minmax(0,1fr)_auto]"
              >
                <span className="figure text-sm">
                  {years(entry.startYear, entry.endYear)}
                </span>
                <span>
                  <b className="block text-lead font-normal">{entry.degree}</b>
                  <span className="text-soft">
                    {entry.institution}, {entry.location}
                  </span>
                </span>
                {entry.score ? (
                  <span className="micro sm:text-right">{entry.score}</span>
                ) : null}
              </li>
            ))}
          </ol>
        </Container>
      ) : null}

      <Container
        as="section"
        aria-labelledby="reach-heading"
        className="mt-section pb-section"
      >
        <SectionHead
          id="reach-heading"
          kicker="Correspondence"
          title="Contact"
        />
        <ul className="grid gap-x-10 gap-y-2 pt-6 sm:grid-cols-2 lg:grid-cols-4">
          <li>
            <a
              href={`mailto:${profile.email}`}
              className="inline-flex min-h-11 items-center text-lead break-all underline decoration-line-strong underline-offset-[0.28em] fine:hover:text-beam"
            >
              {profile.email}
            </a>
            <div>
              <CopyEmail
                email={profile.email}
                className="inline-flex min-h-11 items-center micro fine:hover:text-ink"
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
              Data sheet (resume)
              <Ray />
            </Link>
          </li>
          <li>
            <Link href="/ask" className={actionLinkClass}>
              Ask a question in public
              <Ray />
            </Link>
          </li>
        </ul>
      </Container>
    </Page>
  );
}
