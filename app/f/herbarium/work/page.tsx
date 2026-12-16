import type { Metadata } from "next";
import Link from "next/link";
import { Page } from "@/flavors/herbarium/components/site/page";
import { PhenologyChart } from "@/flavors/herbarium/components/specimen/phenology-chart";
import { Container } from "@/flavors/herbarium/components/ui/container";
import { ExternalLink } from "@/flavors/herbarium/components/ui/external-link";
import { linkClass } from "@/flavors/herbarium/components/ui/link-class";
import { PageHeader } from "@/flavors/herbarium/components/ui/page-header";
import { RichText } from "@/flavors/herbarium/components/ui/rich-text";
import { SectionHead } from "@/flavors/herbarium/components/ui/section-head";

import { sitePage } from "@/content/site";
import { getExperience } from "@/lib/data";
import { employmentLabels } from "@/lib/data/labels";
import { formatMonthYear, formatTenure, monthIndex } from "@/lib/format";
import { pageMetadata } from "@/lib/metadata";

const page = sitePage("/work");

export function generateMetadata(): Promise<Metadata> {
  return pageMetadata(page);
}

/** The field record: the phenology chart of every role, then each role's entry, newest first. */
export default async function WorkPage() {
  const experience = await getExperience();
  const today = new Date();
  const first = experience.at(-1);
  const months = first
    ? monthIndex(today) - monthIndex(first.startDate) + 1
    : 0;
  const entries = experience.map((role, i) => ({
    role,
    n: experience.length - i,
    tenure: formatTenure(role.startDate, role.endDate ?? today),
  }));

  return (
    <Page>
      <PageHeader
        label="Field record"
        title="Experience"
        lede={page.description}
        meta={[
          { label: "Stations", value: `${experience.length} roles` },
          {
            label: "In the field",
            value: `${Math.floor(months / 12)} years, ${months % 12} months`,
          },
          ...(first
            ? [
                {
                  label: "First entry",
                  value: formatMonthYear(first.startDate),
                },
              ]
            : []),
        ]}
      />

      <Container className="mt-section">
        <PhenologyChart
          roles={experience}
          today={today}
          hrefFor={(role) => `#${role.id}`}
        />
      </Container>

      <Container
        as="section"
        aria-labelledby="entries-heading"
        className="mt-section"
      >
        <SectionHead
          id="entries-heading"
          kicker="Entries in the field record"
          title={
            <>
              Every station, <em>newest first</em>
            </>
          }
        />
        <ol>
          {entries.map(({ role, n, tenure }) => (
            <li
              key={role.id}
              id={role.id}
              className="grid scroll-mt-8 gap-x-10 gap-y-5 border-b border-line py-10 lg:grid-cols-12"
            >
              <div className="lg:col-span-4">
                <p className="label">
                  Station {String(n).padStart(2, "0")} &middot;{" "}
                  {role.endDate ? (
                    "Closed"
                  ) : (
                    <span className="text-accent">In flower</span>
                  )}
                </p>
                <h3 className="mt-3 text-h2">{role.company}</h3>
                <p className="mt-2 text-lead text-soft">{role.title}</p>
                <dl className="mt-5 grid grid-cols-[5.5rem_1fr] gap-y-1.5 text-sm">
                  <dt className="label leading-[1.6]">Dates</dt>
                  <dd>
                    {formatMonthYear(role.startDate)} to{" "}
                    {role.endDate ? formatMonthYear(role.endDate) : "now"}
                  </dd>
                  <dt className="label leading-[1.6]">Length</dt>
                  <dd>{tenure}</dd>
                  <dt className="label leading-[1.6]">Terms</dt>
                  <dd>
                    {role.employmentNote ??
                      employmentLabels[role.employmentType]}
                  </dd>
                  <dt className="label leading-[1.6]">Locality</dt>
                  <dd>
                    {role.remote ? `Remote, ${role.location}` : role.location}
                  </dd>
                </dl>
                {role.companyUrl ? (
                  <p className="mt-4">
                    <ExternalLink
                      href={role.companyUrl}
                      className="inline-flex min-h-11 items-center text-sm"
                    >
                      {role.company}
                    </ExternalLink>
                  </p>
                ) : null}
              </div>
              <div className="min-w-0 lg:col-span-7 lg:col-start-6">
                {role.note ? (
                  <p className="binomial text-[clamp(1.25rem,1rem+0.8vw,1.625rem)] leading-snug">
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
                          className="mt-2.5 h-px w-3 bg-accent"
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
          Skills and education are with{" "}
          <Link href="/about" className={`text-ink ${linkClass}`}>
            the collector
          </Link>
          .
        </p>
      </Container>
    </Page>
  );
}
