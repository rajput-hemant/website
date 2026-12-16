import type { Metadata } from "next";
import Link from "next/link";
import { Container } from "@/flavors/enfilade/components/primitives/container";
import { ExternalLink } from "@/flavors/enfilade/components/primitives/external-link";
import { linkClass } from "@/flavors/enfilade/components/primitives/link-class";
import { PageHeader } from "@/flavors/enfilade/components/primitives/page-header";
import { RichText } from "@/flavors/enfilade/components/primitives/rich-text";
import { SectionHead } from "@/flavors/enfilade/components/primitives/section-head";
import { Page } from "@/flavors/enfilade/components/site/page";
import { Chronology } from "@/flavors/enfilade/components/works/chronology";
import { pad2, practiceSince } from "@/flavors/enfilade/lib/gallery";

import { sitePage } from "@/content/site";
import { getExperience } from "@/lib/data";
import { employmentLabels } from "@/lib/data/labels";
import { formatMonthYear, formatTenure } from "@/lib/format";
import { pageMetadata } from "@/lib/metadata";

const page = sitePage("/work");

export function generateMetadata(): Promise<Metadata> {
  return pageMetadata(page);
}

/** The chronology wall, then each role's notes, newest first. */
export default async function WorkPage() {
  const experience = await getExperience();
  const today = new Date();
  const entries = experience.map((role, i) => ({
    role,
    n: experience.length - i,
    tenure: formatTenure(role.startDate, role.endDate ?? today),
    current: role.endDate === undefined,
  }));
  const since = practiceSince(experience);

  return (
    <Page>
      <PageHeader
        gallery="II"
        room="Chronology"
        title="Experience"
        lede={page.description}
        meta={[
          { label: "Roles", value: String(experience.length) },
          { label: "Practising since", value: since ? String(since) : "Now" },
          {
            label: "Current",
            value:
              experience.find((role) => role.endDate === undefined)?.company ??
              "Between roles",
          },
        ]}
      />

      <Chronology experience={experience} full />

      <Container
        as="section"
        aria-labelledby="notes-heading"
        className="mt-section"
      >
        <SectionHead
          id="notes-heading"
          kicker="Notes on each role"
          title="Every role, newest first"
        />
        <ol>
          {entries.map(({ role, n, tenure, current }) => (
            <li
              key={role.id}
              id={role.id}
              className="grid scroll-mt-8 gap-x-10 gap-y-5 border-b border-line py-10 lg:grid-cols-12"
            >
              <div className="lg:col-span-4">
                <p className="smallcaps">
                  Role {pad2(n)} ·{" "}
                  {current ? (
                    <b className="font-medium text-patina">Current</b>
                  ) : (
                    "Closed"
                  )}
                </p>
                <h3 className="mt-3 text-[clamp(2rem,1.3rem+2.4vw,3.25rem)] leading-[1]">
                  {role.company}
                </h3>
                <p className="mt-3 text-lead font-medium">{role.title}</p>
                <dl className="mt-5 grid grid-cols-[5.5rem_1fr] gap-y-1.5 text-sm">
                  <dt className="smallcaps">Dates</dt>
                  <dd>
                    {formatMonthYear(role.startDate)} to{" "}
                    {role.endDate ? formatMonthYear(role.endDate) : "now"}
                  </dd>
                  <dt className="smallcaps">Length</dt>
                  <dd>{tenure}</dd>
                  <dt className="smallcaps">Terms</dt>
                  <dd>
                    {role.employmentNote ??
                      employmentLabels[role.employmentType]}
                  </dd>
                  <dt className="smallcaps">Where</dt>
                  <dd>
                    {role.remote ? `Remote, ${role.location}` : role.location}
                  </dd>
                </dl>
                {role.companyUrl ? (
                  <p className="mt-4">
                    <ExternalLink
                      href={role.companyUrl}
                      className="inline-flex min-h-11 items-center text-sm font-medium"
                    >
                      {role.company}
                    </ExternalLink>
                  </p>
                ) : null}
              </div>
              <div className="min-w-0 lg:col-span-7 lg:col-start-6">
                {role.note ? (
                  <p className="text-[clamp(1.25rem,1rem+0.8vw,1.625rem)] leading-snug font-medium tracking-[-0.015em]">
                    {role.note}
                  </p>
                ) : null}
                <RichText value={role.body} className="mt-5 text-soft" />
                {role.highlights.length > 0 ? (
                  <ul className="mt-6 grid gap-2.5">
                    {role.highlights.map((highlight) => (
                      <li
                        key={highlight}
                        className="grid grid-cols-[1.25rem_minmax(0,1fr)] gap-2 leading-snug"
                      >
                        <span
                          aria-hidden
                          className="mt-2 size-1.5 rounded-full bg-patina"
                        />
                        {highlight}
                      </li>
                    ))}
                  </ul>
                ) : null}
                {role.continuedFrom || role.continuedInto ? (
                  <p className="mt-6 text-sm text-soft">
                    {role.continuedFrom ? (
                      <>
                        Continued from{" "}
                        <a
                          href={`#${role.continuedFrom.id}`}
                          className={`text-ink ${linkClass}`}
                        >
                          {role.continuedFrom.company}
                        </a>
                        {role.continuedFrom.note
                          ? `, ${role.continuedFrom.note}`
                          : ""}
                        .{" "}
                      </>
                    ) : null}
                    {role.continuedInto ? (
                      <>
                        Continued into{" "}
                        <a
                          href={`#${role.continuedInto.id}`}
                          className={`text-ink ${linkClass}`}
                        >
                          {role.continuedInto.company}
                        </a>
                        {role.continuedInto.note
                          ? `, ${role.continuedInto.note}`
                          : ""}
                        .
                      </>
                    ) : null}
                  </p>
                ) : null}
                {role.endNote ? (
                  <p className="mt-2 text-sm text-soft">
                    Ended: {role.endNote}
                  </p>
                ) : null}
              </div>
            </li>
          ))}
        </ol>
        <p className="mt-6 text-soft">
          Skills and education are in the{" "}
          <Link href="/about" className={`text-ink ${linkClass}`}>
            statement
          </Link>
          .
        </p>
      </Container>
    </Page>
  );
}
