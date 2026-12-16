import type { Metadata } from "next";
import Link from "next/link";
import { Container } from "@/flavors/enfilade/components/primitives/container";
import { ExternalLink } from "@/flavors/enfilade/components/primitives/external-link";
import { actionLinkClass } from "@/flavors/enfilade/components/primitives/link-class";
import { PageHeader } from "@/flavors/enfilade/components/primitives/page-header";
import { RichText } from "@/flavors/enfilade/components/primitives/rich-text";
import { SectionHead } from "@/flavors/enfilade/components/primitives/section-head";
import { CopyEmail } from "@/flavors/enfilade/components/site/copy-email";
import { Page } from "@/flavors/enfilade/components/site/page";

import { sitePage } from "@/content/site";
import { getEducation, getProfile, getSkills } from "@/lib/data";
import { pageMetadata } from "@/lib/metadata";

const page = sitePage("/about");

export function generateMetadata(): Promise<Metadata> {
  return pageMetadata(page);
}

const years = (start: number | undefined, end: number) =>
  start && start !== end ? `${start} to ${end}` : String(end);

/** The statement: the bio as wall text, the materials (skills), education and the address. */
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
        gallery="IV"
        room="Statement"
        title={page.title}
        lede={page.description}
        meta={[
          { label: "Studio", value: profile.location },
          { label: "Materials", value: `${total} skills` },
          { label: "Kinds", value: `${skills.length} groups` },
        ]}
      />

      <Container
        as="section"
        aria-labelledby="statement-heading"
        className="mt-section"
      >
        <div className="grid gap-10 border-t border-line-strong pt-8 lg:grid-cols-12">
          <h2 id="statement-heading" className="smallcaps lg:col-span-3">
            Artist&rsquo;s statement
          </h2>
          <div className="lg:col-span-9">
            <RichText
              value={profile.bio}
              className="max-w-[40ch] font-display text-[clamp(1.75rem,1.1rem+2vw,3rem)] leading-[1.16] [&_p+p]:mt-6"
            />
            <p className="mt-8 text-soft">
              <cite className="text-ink">{profile.name}</cite>,{" "}
              {profile.location}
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
            kicker="Materials, by kind"
            title="Skills"
            aside={`${total} materials in ${skills.length} kinds`}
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
                <span className="smallcaps text-label-lg text-ink!">
                  {years(entry.startYear, entry.endYear)}
                </span>
                <span>
                  <b className="block text-lead font-medium">{entry.degree}</b>
                  <span className="text-soft">
                    {entry.institution}, {entry.location}
                  </span>
                </span>
                {entry.score ? (
                  <span className="smallcaps sm:text-right">{entry.score}</span>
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
        <SectionHead id="reach-heading" kicker="Enquiries" title="Contact" />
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
                className="inline-flex min-h-11 items-center smallcaps fine:hover:text-ink"
              />
            </div>
          </li>
          {profile.links.map((link) => (
            <li key={link.url}>
              <ExternalLink
                href={link.url}
                className="inline-flex min-h-11 items-center text-lead font-medium"
              >
                {link.label}
              </ExternalLink>
            </li>
          ))}
          <li>
            <Link href="/resume" className={`${actionLinkClass} text-lead`}>
              The curriculum vitae (resume)
            </Link>
          </li>
          <li>
            <Link href="/ask" className={`${actionLinkClass} text-lead`}>
              Write in the visitor book
            </Link>
          </li>
        </ul>
      </Container>
    </Page>
  );
}
