import type { Metadata } from "next";
import Link from "next/link";
import { XylemDisc } from "@/flavors/herbarium/components/objects/xylem-disc";
import { Page } from "@/flavors/herbarium/components/site/page";
import { PhenologyChart } from "@/flavors/herbarium/components/specimen/phenology-chart";
import { ExternalLink } from "@/flavors/herbarium/components/ui/external-link";
import { linkClass } from "@/flavors/herbarium/components/ui/link-class";
import { RichText } from "@/flavors/herbarium/components/ui/rich-text";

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

  const span = `${Math.floor(months / 12)} years, ${months % 12} months`;

  return (
    <Page>
      <div className="mx-auto w-full max-w-[96rem] px-gutter pt-[clamp(1.75rem,1rem+2.5vw,3.5rem)]">
        <header className="grid gap-x-10 gap-y-5 lg:grid-cols-12 lg:items-end">
          <div className="lg:col-span-7">
            <p className="label">
              Field record &middot; {experience.length} stations &middot; {span}
            </p>
            <h1 className="mt-4 text-title">
              Where the work <em>grew</em>
            </h1>
          </div>
          <p className="max-w-[42ch] text-soft lg:col-span-5">
            {page.description}
            {first ? (
              <> First entry {formatMonthYear(first.startDate)}.</>
            ) : null}
          </p>
        </header>

        <section
          aria-labelledby="chart-heading"
          className="sheet mt-10 px-[clamp(1rem,0.5rem+2vw,2.5rem)] py-6"
        >
          <h2 id="chart-heading" className="label text-ink">
            Phenology of the record &middot; each station&rsquo;s season, in
            years
          </h2>
          <PhenologyChart
            roles={experience}
            today={today}
            hrefFor={(role) => `#${role.id}`}
            className="mt-4"
          />
        </section>

        <XylemDisc roles={experience} today={today} />

        <section aria-labelledby="entries-heading" className="mt-section">
          <h2 id="entries-heading" className="sr-only">
            Every station, newest first
          </h2>
          <ol className="stem-record">
            {entries.map(({ role, n, tenure }) => (
              <li key={role.id} id={role.id} className="stem-entry">
                <div aria-hidden className="stem-entry__stem">
                  <span className="stem-entry__seg" />
                  <span
                    className="stem-entry__node"
                    data-open={role.endDate ? undefined : ""}
                  >
                    <svg
                      viewBox="-20 -20 40 40"
                      className="stem-entry__leaf"
                      data-side={n % 2 ? "right" : "left"}
                    >
                      {role.endDate ? (
                        <path d="M0 0C6-10 18-12 19-11C18-3 9 3 0 0Z" />
                      ) : (
                        <g>
                          {[0, 72, 144, 216, 288].map((a) => (
                            <ellipse
                              key={a}
                              cx="0"
                              cy="-7"
                              rx="3.4"
                              ry="7"
                              transform={`rotate(${a})`}
                            />
                          ))}
                          <circle r="2.4" />
                        </g>
                      )}
                    </svg>
                  </span>
                </div>
                <div className="stem-entry__facts">
                  <p className="label">
                    Station {String(n).padStart(2, "0")} &middot;{" "}
                    {role.endDate ? (
                      "Closed"
                    ) : (
                      <span className="text-accent">In flower</span>
                    )}
                  </p>
                  <h3 className="mt-3 text-h3">{role.company}</h3>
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
                <div className="stem-entry__notes">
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
          <p className="mt-10 text-soft">
            Skills and education are with{" "}
            <Link href="/about" className={`text-ink ${linkClass}`}>
              the collector
            </Link>
            .
          </p>
        </section>
      </div>
    </Page>
  );
}
