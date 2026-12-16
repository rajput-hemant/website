import type { Metadata } from "next";
import { Page } from "@/flavors/device/components/site/page";
import { PageHeader } from "@/flavors/device/components/site/page-header";
import { Container } from "@/flavors/device/components/ui/container";
import { ExternalLink } from "@/flavors/device/components/ui/external-link";
import { linkClass } from "@/flavors/device/components/ui/link-class";
import { RichText } from "@/flavors/device/components/ui/rich-text";
import { SectionHead } from "@/flavors/device/components/ui/section-head";
import { duration, revisions } from "@/flavors/device/lib/product";
import { cssVars } from "@/flavors/device/lib/utils";

import { sitePage } from "@/content/site";
import { getExperience } from "@/lib/data";
import { employmentLabels } from "@/lib/data/labels";
import { formatMonthYear } from "@/lib/format";
import { pageMetadata } from "@/lib/metadata";

const page = sitePage("/work");

export function generateMetadata(): Promise<Metadata> {
  return pageMetadata(page);
}

const pct = (n: number) => `${(n * 100).toFixed(2)}%`;

/**
 * The revision history: every role as a hardware revision, lettered from
 * the first, charted on the span it covers, then each revision's notes.
 */
export default async function WorkPage() {
  const experience = await getExperience();
  const today = new Date();
  const history = revisions(experience, today);
  const startYear = history.start.getUTCFullYear();
  const endYear = today.getUTCFullYear();
  // A year's tick marks its January, so a start part-way through a year
  // is labelled by its month instead of a year tick in the wrong place.
  const firstTick =
    history.start.getUTCMonth() === 0 ? startYear : startYear + 1;
  const startLabel =
    firstTick === startYear
      ? null
      : `${history.start.toLocaleString("en", { month: "short", timeZone: "UTC" })} ${String(startYear).slice(2)}`;
  const ticks = Array.from(
    { length: Math.max(0, endYear - firstTick + 1) },
    (_, i) => firstTick + i
  ).filter(
    (year, i, all) => all.length <= 12 || i % 2 === 0 || year === endYear
  );
  const yearAt = (year: number) =>
    Math.min(
      1,
      Math.max(
        0,
        ((year - startYear) * 12 - history.start.getUTCMonth()) / history.months
      )
    );

  return (
    <Page>
      <PageHeader
        href="/work"
        title={page.title}
        lede={page.description}
        meta={[
          { label: "Revisions", value: String(history.revisions.length) },
          { label: "In service", value: duration(history.months) },
          { label: "First", value: formatMonthYear(history.start) },
          {
            label: "Current",
            value: history.revisions[0]
              ? `Rev ${history.revisions[0].letter}`
              : "n/a",
          },
        ]}
      />

      <Container as="section" aria-labelledby="chart-heading" className="mt-12">
        <h2
          id="chart-heading"
          className="border-b border-line-strong pb-3 label"
        >
          Revision chart, {startYear} to {endYear}
        </h2>
        <ol className="relative mt-2">
          {history.revisions.map((revision) => (
            <li
              key={revision.role.id}
              className="grid grid-cols-[4rem_minmax(0,1fr)] items-center gap-3 border-b border-line py-2 sm:grid-cols-[5rem_12rem_minmax(0,1fr)]"
            >
              <a
                href={`#${revision.role.id}`}
                className="flex min-h-9 items-center gap-2 figure text-label-lg fine:hover:text-signal-ink"
              >
                Rev {revision.letter}
                <span className="sr-only">
                  : {revision.role.company}, {duration(revision.months)}
                </span>
              </a>
              <span className="hidden truncate text-sm text-soft sm:block">
                {revision.role.company}
              </span>
              <span
                aria-hidden
                className="relative col-span-1 h-3 rounded-full bg-sunk"
              >
                <span
                  style={cssVars({
                    "--from": pct(revision.from),
                    "--to": pct(1 - revision.to),
                  })}
                  className={
                    revision.current
                      ? "absolute inset-y-0 right-(--to) left-(--from) min-w-1.5 rounded-full bg-signal"
                      : "absolute inset-y-0 right-(--to) left-(--from) min-w-1.5 rounded-full bg-ink"
                  }
                />
              </span>
            </li>
          ))}
        </ol>
        <div
          aria-hidden
          className="relative mt-2 ml-[calc(4rem+0.75rem)] h-5 sm:ml-[calc(17rem+1.5rem)]"
        >
          {startLabel && yearAt(firstTick) > 0.1 ? (
            <span className="absolute left-0 figure text-label text-faint">
              {startLabel}
            </span>
          ) : null}
          {ticks.map((year) => (
            <span
              key={year}
              style={cssVars({ "--at": pct(yearAt(year)) })}
              className="absolute left-(--at) -translate-x-1/2 figure text-label text-faint before:absolute before:-top-2 before:left-1/2 before:h-1.5 before:w-px before:bg-line-strong"
            >
              {String(year).slice(2)}
            </span>
          ))}
        </div>
      </Container>

      <Container
        as="section"
        aria-labelledby="notes-heading"
        className="mt-section"
      >
        <SectionHead
          id="notes-heading"
          kicker="Revision notes"
          title="Every revision, newest first"
        />
        <ol>
          {history.revisions.map(({ role, letter, months, current }) => (
            <li
              key={role.id}
              id={role.id}
              className="grid scroll-mt-8 gap-x-10 gap-y-5 border-b border-line py-10 lg:grid-cols-12"
            >
              <div className="lg:col-span-4">
                <p className="flex items-center gap-2.5 label">
                  <span className="figure text-ink">Rev {letter}</span>
                  {current ? (
                    <span className="flex items-center gap-1.5 text-signal-ink">
                      <span aria-hidden className="led" data-on="" />
                      Current
                    </span>
                  ) : (
                    <span>Superseded</span>
                  )}
                </p>
                <h3 className="mt-3 text-h2">{role.company}</h3>
                <p className="mt-3 text-lead font-medium">{role.title}</p>
                <dl className="mt-5 grid grid-cols-[5.5rem_1fr] gap-y-1.5 text-sm">
                  <dt className="label">Dates</dt>
                  <dd>
                    {formatMonthYear(role.startDate)} to{" "}
                    {role.endDate ? formatMonthYear(role.endDate) : "now"}
                  </dd>
                  <dt className="label">Length</dt>
                  <dd className="figure">{duration(months)}</dd>
                  <dt className="label">Terms</dt>
                  <dd>
                    {role.employmentNote ??
                      employmentLabels[role.employmentType]}
                  </dd>
                  <dt className="label">Where</dt>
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
                  <p className="text-h3 leading-snug">{role.note}</p>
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
                          className="mt-2 size-1.5 rounded-[1px] bg-ink"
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
      </Container>
    </Page>
  );
}
