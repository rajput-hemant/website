import type { Metadata } from "next";
import Link from "next/link";
import { EphemerisTable } from "@/flavors/almanac/components/almanac/ephemeris-table";
import { VisibilityChart } from "@/flavors/almanac/components/almanac/visibility-chart";
import { Page } from "@/flavors/almanac/components/site/page";
import { Container } from "@/flavors/almanac/components/ui/container";
import { ExternalLink } from "@/flavors/almanac/components/ui/external-link";
import { linkClass } from "@/flavors/almanac/components/ui/link-class";
import { PageHeader } from "@/flavors/almanac/components/ui/page-header";
import { RichText } from "@/flavors/almanac/components/ui/rich-text";
import { SectionHead } from "@/flavors/almanac/components/ui/section-head";
import {
  ephemeris,
  pad2,
  safeMonthYear,
  transit,
  visibility,
} from "@/flavors/almanac/lib/almanac";

import { sitePage } from "@/content/site";
import { getExperience } from "@/lib/data";
import { employmentLabels } from "@/lib/data/labels";
import { pageMetadata } from "@/lib/metadata";

const page = sitePage("/work");

export function generateMetadata(): Promise<Metadata> {
  return pageMetadata(page);
}

/** The ephemeris: when each role rose and set, the visibility diagram, then each body in full. */
export default async function WorkPage() {
  const experience = await getExperience();
  const today = new Date();
  const rows = ephemeris(experience, today);
  const chart = visibility(rows, today);
  const total = rows.reduce((n, r) => n + r.months, 0);
  const first = rows.at(-1);

  return (
    <Page>
      <PageHeader
        href="/work"
        title="Experience"
        lede={page.description}
        meta={[
          { label: "Bodies", value: `${rows.length} roles` },
          { label: "Above the horizon", value: transit(total) },
          ...(first
            ? [
                {
                  label: "First rising",
                  value: safeMonthYear(first.role.startDate),
                },
              ]
            : []),
        ]}
      />

      {chart ? (
        <Container
          as="section"
          aria-labelledby="chart-heading"
          className="mt-section"
        >
          <SectionHead
            id="chart-heading"
            kicker="Visibility of the bodies, by year"
            title={
              <>
                When each was <em>up</em>
              </>
            }
            aside="Hatched: still above the horizon"
            size="h3"
          />
          <div
            role="region"
            aria-label="Visibility chart"
            tabIndex={0}
            className="mt-6 overflow-x-auto focus-visible:outline-2 focus-visible:outline-focus"
          >
            <VisibilityChart
              chart={chart}
              rows={rows}
              className="min-w-[40rem]"
            />
          </div>
          <EphemerisTable
            rows={rows}
            hrefFor={(id) => `#${id}`}
            caption="Roles, newest first: when each began, when it ended, and how long it ran"
            className="mt-10"
          />
        </Container>
      ) : null}

      <Container
        as="section"
        aria-labelledby="bodies-heading"
        className="mt-section"
      >
        <SectionHead
          id="bodies-heading"
          kicker="The bodies in full"
          title="Every role, newest first"
        />
        <ol>
          {rows.map(({ role, months, current }, i) => (
            <li
              key={role.id}
              id={role.id}
              className="grid scroll-mt-8 gap-x-14 gap-y-5 border-b border-line py-10 lg:grid-cols-12"
            >
              <div className="lg:col-span-4">
                <p className="caps">
                  Body {pad2(rows.length - i)} <span aria-hidden>·</span>{" "}
                  {current ? (
                    <span className="text-accent">above the horizon</span>
                  ) : (
                    "set"
                  )}
                </p>
                <h3 className="mt-2 text-[clamp(2rem,1.4rem+2vw,3rem)] leading-[1.02]">
                  {role.company}
                </h3>
                <p className="mt-2 italic-serif text-lead text-soft">
                  {role.title}
                </p>
                <dl className="mt-5 grid grid-cols-[6.5rem_1fr] gap-y-1 text-[1.0625rem] figures">
                  <dt className="caps">Rose</dt>
                  <dd>{safeMonthYear(role.startDate)}</dd>
                  <dt className="caps">Set</dt>
                  <dd>
                    {role.endDate ? safeMonthYear(role.endDate) : "not yet"}
                  </dd>
                  <dt className="caps">Transit</dt>
                  <dd>{transit(months)}</dd>
                  <dt className="caps">Terms</dt>
                  <dd>
                    {role.employmentNote ??
                      employmentLabels[role.employmentType]}
                  </dd>
                  <dt className="caps">Station</dt>
                  <dd>
                    {role.remote ? `Remote, ${role.location}` : role.location}
                  </dd>
                </dl>
                {role.companyUrl ? (
                  <p className="mt-3">
                    <ExternalLink
                      href={role.companyUrl}
                      className="inline-flex min-h-11 items-center"
                    >
                      {role.company}
                    </ExternalLink>
                  </p>
                ) : null}
              </div>
              <div className="min-w-0 lg:col-span-7 lg:col-start-6">
                {role.note ? (
                  <p className="italic-serif text-[clamp(1.375rem,1.1rem+0.8vw,1.75rem)] leading-snug">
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
                        <span aria-hidden className="text-accent">
                          ✦
                        </span>
                        {highlight}
                      </li>
                    ))}
                  </ul>
                ) : null}
                {role.continuedFrom || role.continuedInto ? (
                  <p className="mt-6 text-soft">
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
                  <p className="mt-2 text-soft">Set: {role.endNote}</p>
                ) : null}
              </div>
            </li>
          ))}
        </ol>
        <p className="mt-6 text-soft">
          The observer&rsquo;s instruments and training are on{" "}
          <Link href="/about" className={`text-ink ${linkClass}`}>
            the observer&rsquo;s plate
          </Link>
          .
        </p>
      </Container>
    </Page>
  );
}
