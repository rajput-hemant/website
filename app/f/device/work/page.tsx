import type { Metadata } from "next";
import { Page } from "@/flavors/device/components/site/page";
import { SectionSpy } from "@/flavors/device/components/site/section-spy";
import { ExternalLink } from "@/flavors/device/components/ui/external-link";
import { linkClass } from "@/flavors/device/components/ui/link-class";
import { RichText } from "@/flavors/device/components/ui/rich-text";
import { duration, pad2, revisions } from "@/flavors/device/lib/product";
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

  const ids = history.revisions.map(({ role }) => role.id);

  return (
    <Page>
      <div className="mx-auto grid max-w-[96rem] gap-x-12 gap-y-10 px-gutter pt-6 lg:grid-cols-12 lg:pt-8">
        <aside
          aria-labelledby="page-title"
          className="lg:sticky lg:top-6 lg:col-span-4 lg:self-start"
        >
          <p className="flex items-center justify-between border-b border-line-strong pb-2 label">
            <span className="flex items-center gap-3">
              <span className="figure text-ink">02</span> Revision history
            </span>
            <span className="figure">
              {pad2(history.revisions.length)} revisions
            </span>
          </p>
          <h1
            id="page-title"
            className="mt-5 text-title leading-none tracking-[-0.04em] narrow"
          >
            {page.title}
          </h1>
          <p className="mt-4 max-w-[38ch] text-soft">{page.description}</p>

          <figure className="module mt-8 rounded-[14px] p-4">
            <figcaption className="flex items-center justify-between label">
              <span>Revision chart</span>
              <span className="figure">
                {startYear} to {endYear}
              </span>
            </figcaption>
            <ol className="mt-3 grid gap-1">
              {history.revisions.map((revision) => (
                <li key={revision.role.id}>
                  <a
                    href={`#${revision.role.id}`}
                    data-spy={revision.role.id}
                    className="rev-row grid min-h-9 grid-cols-[3.25rem_minmax(0,1fr)] items-center gap-3 rounded-[6px] px-2"
                  >
                    <span className="figure text-label-lg">
                      Rev {revision.letter}
                      <span className="sr-only">
                        : {revision.role.company}, {duration(revision.months)}
                      </span>
                    </span>
                    <span
                      aria-hidden
                      className="relative h-2.5 rounded-full bg-sunk"
                    >
                      <span
                        style={cssVars({
                          "--from": pct(revision.from),
                          "--to": pct(1 - revision.to),
                        })}
                        className={
                          revision.current
                            ? "rev-bar absolute inset-y-0 right-(--to) left-(--from) min-w-1.5 rounded-full bg-signal"
                            : "rev-bar absolute inset-y-0 right-(--to) left-(--from) min-w-1.5 rounded-full bg-ink"
                        }
                      />
                    </span>
                  </a>
                </li>
              ))}
            </ol>
            <div
              aria-hidden
              className="relative mt-2 mr-2 ml-[calc(3.25rem+1.25rem)] h-5"
            >
              {startLabel && yearAt(firstTick) > 0.18 ? (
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
            <dl className="mt-4 grid grid-cols-2 border-t border-line pt-3">
              <div className="grid gap-1">
                <dt className="label">In service</dt>
                <dd className="figure">{duration(history.months)}</dd>
              </div>
              <div className="grid gap-1">
                <dt className="label">First</dt>
                <dd className="figure">{formatMonthYear(history.start)}</dd>
              </div>
            </dl>
          </figure>
        </aside>

        <section
          aria-labelledby="notices-heading"
          className="min-w-0 lg:col-span-8"
        >
          <h2 id="notices-heading" className="sr-only">
            Change notices, newest first
          </h2>
          <ol className="grid gap-8">
            {history.revisions.map(({ role, letter, months, current }, i) => {
              const older = history.revisions[i + 1];
              return (
                <li
                  key={role.id}
                  id={role.id}
                  className="ecn scroll-mt-6 rounded-[14px] border border-line-strong"
                >
                  <dl className="grid grid-cols-2 border-b border-line-strong sm:grid-cols-4">
                    <div className="ecn-cell">
                      <dt className="label">Change notice</dt>
                      <dd className="flex items-center gap-2 figure text-lead">
                        Rev {letter}
                        {current ? (
                          <span aria-hidden className="led" data-on="" />
                        ) : null}
                      </dd>
                    </div>
                    <div className="ecn-cell">
                      <dt className="label">Supersedes</dt>
                      <dd className="figure text-lead">
                        {older ? `Rev ${older.letter}` : "First issue"}
                      </dd>
                    </div>
                    <div className="ecn-cell">
                      <dt className="label">Effective</dt>
                      <dd className="figure">
                        {formatMonthYear(role.startDate)} to{" "}
                        {role.endDate ? formatMonthYear(role.endDate) : "now"}
                      </dd>
                    </div>
                    <div className="ecn-cell">
                      <dt className="label">Status</dt>
                      <dd className={current ? "text-signal-ink" : "text-soft"}>
                        {current ? "Current" : "Superseded"},{" "}
                        <span className="figure">{duration(months)}</span>
                      </dd>
                    </div>
                  </dl>
                  <div className="grid gap-x-8 gap-y-5 p-5 sm:p-7 xl:grid-cols-[minmax(0,15rem)_minmax(0,1fr)]">
                    <div>
                      <h3 className="text-h2 leading-tight">{role.company}</h3>
                      <p className="mt-2 font-medium">{role.title}</p>
                      <p className="mt-3 text-sm text-soft">
                        {role.employmentNote ??
                          employmentLabels[role.employmentType]}
                        <br />
                        {role.remote
                          ? `Remote, ${role.location}`
                          : role.location}
                      </p>
                      {role.companyUrl ? (
                        <p className="mt-2">
                          <ExternalLink
                            href={role.companyUrl}
                            className="inline-flex min-h-11 items-center text-sm font-medium"
                          >
                            {role.company}
                          </ExternalLink>
                        </p>
                      ) : null}
                    </div>
                    <div className="min-w-0">
                      {role.note ? (
                        <p className="text-h3 leading-snug">{role.note}</p>
                      ) : null}
                      <RichText
                        value={role.body}
                        className="mt-4 text-soft first:mt-0"
                      />
                      {role.highlights.length > 0 ? (
                        <div className="mt-6 border-t border-line pt-4">
                          <p className="label">Changes in this revision</p>
                          <ul className="mt-3 grid gap-2">
                            {role.highlights.map((highlight) => (
                              <li
                                key={highlight}
                                className="grid grid-cols-[1.25rem_minmax(0,1fr)] gap-2 leading-snug"
                              >
                                <span
                                  aria-hidden
                                  className="figure text-signal-ink"
                                >
                                  +
                                </span>
                                {highlight}
                              </li>
                            ))}
                          </ul>
                        </div>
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
                  </div>
                </li>
              );
            })}
          </ol>
          <SectionSpy ids={ids} />
        </section>
      </div>
    </Page>
  );
}
