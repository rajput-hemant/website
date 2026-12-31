import type { Metadata } from "next";
import { MoonGlyph } from "@/flavors/almanac/components/almanac/moon-glyph";
import { Sundial } from "@/flavors/almanac/components/almanac/sundial";
import { Page } from "@/flavors/almanac/components/site/page";
import { RunningHead } from "@/flavors/almanac/components/site/running-head";
import { linkClass } from "@/flavors/almanac/components/ui/link-class";
import { pad2 } from "@/flavors/almanac/lib/almanac";
import { illumination, moonPhase, phaseName } from "@/flavors/almanac/lib/moon";
import { epoch } from "@/flavors/almanac/lib/sky";
import { dialYears } from "@/flavors/almanac/lib/sundial";

import { sitePage } from "@/content/site";
import { getChangelog, getNow } from "@/lib/data";
import { groupByYear } from "@/lib/data/group-by-year";
import { updateCategoryLabels } from "@/lib/data/labels";
import { formatDate, formatShortDate } from "@/lib/format";
import { pageMetadata } from "@/lib/metadata";
import { hrefProps } from "@/lib/safe-href";

const page = sitePage("/now");

export function generateMetadata(): Promise<Metadata> {
  return pageMetadata(page);
}

/** The observing log: what is under observation now, then every dated entry, by year. */
export default async function NowPage() {
  const [now, changelog] = await Promise.all([getNow(), getChangelog()]);
  const years = groupByYear(changelog);
  const dial = dialYears(changelog);

  const observed = new Date(now.updatedAt);
  const dated = Number.isFinite(observed.getTime());
  const phase = dated ? moonPhase(observed) : 0;

  return (
    <Page>
      <div className="mx-auto w-full max-w-[90rem] px-gutter pt-[clamp(1.25rem,0.8rem+1.6vw,2.5rem)]">
        <RunningHead href="/now" />

        <section
          aria-labelledby="tonight-heading"
          className="now-observing mt-6 grid gap-x-14 gap-y-8 lg:grid-cols-12"
        >
          <div className="min-w-0 lg:col-span-4">
            <h1 id="tonight-heading" className="text-title">
              The observing <em>log</em>
            </h1>
            <p className="mt-4 max-w-[30ch] italic-serif text-lead text-soft">
              {page.description}
            </p>
            {dated ? (
              <div className="mt-8 grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-5 border-y border-ink py-4">
                <MoonGlyph date={observed} className="size-16" />
                <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-0.5 figures">
                  <dt className="caps">Observed</dt>
                  <dd>{formatDate(now.updatedAt)}</dd>
                  <dt className="caps">Epoch</dt>
                  <dd>{epoch(observed)}</dd>
                  <dt className="caps">Moon</dt>
                  <dd>
                    {phaseName(phase)}, {Math.round(illumination(phase) * 100)}%
                    lit
                  </dd>
                </dl>
              </div>
            ) : null}
          </div>

          <div className="min-w-0 lg:col-span-8">
            <h2 className="caps">Under observation this season</h2>
            <ol className="mt-3 border-t border-ink">
              {now.items.map((item, i) => (
                <li
                  key={item.text}
                  className="grid grid-cols-[3.5rem_minmax(0,1fr)] items-baseline gap-x-4 border-b border-line py-5"
                >
                  <span
                    aria-hidden
                    className="italic-serif text-h3 text-accent"
                  >
                    {i + 1}
                  </span>
                  <p className="text-[clamp(1.25rem,1.05rem+0.6vw,1.625rem)] leading-snug">
                    {item.link ? (
                      <a {...hrefProps(item.link)} className={linkClass}>
                        {item.text}
                      </a>
                    ) : (
                      item.text
                    )}
                  </p>
                </li>
              ))}
            </ol>
            {dial.length > 0 ? (
              <section aria-labelledby="dial-heading" className="mt-10">
                <h2 id="dial-heading" className="rule-double caps">
                  The dial of the log
                </h2>
                <p
                  data-print="hide"
                  className="mt-2 max-w-[56ch] italic-serif text-soft"
                >
                  Each hour line is a year of the log, the first at morning and
                  the latest towards evening. Turn the sun, and the
                  gnomon&rsquo;s shadow reads that year.
                </p>
                <Sundial
                  years={dial}
                  className="print-keep mt-5 md:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]"
                />
              </section>
            ) : null}
          </div>
        </section>

        <section
          id="log"
          aria-labelledby="log-heading"
          className="now-log mt-section scroll-mt-8 lg:grid lg:grid-cols-12 lg:gap-x-14"
        >
          <div className="lg:col-span-3">
            <div className="lg:sticky lg:top-6">
              <h2 id="log-heading" className="rule-double caps">
                The log, {changelog.length} entries
              </h2>
              <nav aria-label="Years of the log" className="mt-3">
                <ul className="flex flex-wrap gap-x-5 lg:grid lg:gap-0">
                  {years.map((year) => (
                    <li key={year.year} className="lg:border-b lg:border-line">
                      <a
                        href={`#log-${year.year}`}
                        className="flex min-h-11 items-baseline justify-between gap-4 text-lead figures fine:hover:text-accent"
                      >
                        {year.year}
                        <span className="mono text-faint">
                          {year.entries.length}
                        </span>
                      </a>
                    </li>
                  ))}
                </ul>
              </nav>
            </div>
          </div>
          <div className="mt-8 min-w-0 lg:col-span-9 lg:mt-0">
            {years.map((year) => (
              <section
                key={year.year}
                aria-labelledby={`log-${year.year}`}
                className="mb-10"
              >
                <h3
                  id={`log-${year.year}`}
                  className="scroll-mt-8 border-b border-ink pb-1 text-h2 figures"
                >
                  {year.year}
                </h3>
                <table className="w-full border-collapse">
                  <caption className="sr-only">
                    Log entries for {year.year}, newest first: date, moon, entry
                    and kind
                  </caption>
                  <thead className="sr-only">
                    <tr>
                      <th scope="col">Date</th>
                      <th scope="col">Moon</th>
                      <th scope="col">Entry</th>
                      <th scope="col">Kind</th>
                    </tr>
                  </thead>
                  <tbody>
                    {year.entries.map((entry, i) => (
                      <tr
                        key={entry.id}
                        className="border-b border-line align-baseline"
                      >
                        <td className="w-[9rem] py-3 pr-3 whitespace-nowrap">
                          <span aria-hidden className="mr-2 mono text-faint">
                            {pad2(year.entries.length - i)}
                          </span>
                          <time dateTime={entry.date} className="mono text-ink">
                            {formatShortDate(entry.date)}
                          </time>
                        </td>
                        <td className="w-10 py-3 pr-3 align-middle">
                          {/* Day 1 stands for "the month", as formatShortDate reads it. */}
                          {/^\d{4}-\d{2}-(?!01)\d{2}/.test(entry.date) ? (
                            <MoonGlyph
                              date={new Date(entry.date)}
                              label
                              className="size-4"
                            />
                          ) : (
                            <>
                              <span aria-hidden className="text-faint">
                                ·
                              </span>
                              <span className="sr-only">Day not recorded</span>
                            </>
                          )}
                        </td>
                        <td className="py-3 pr-3 leading-snug">
                          {entry.link ? (
                            <a {...hrefProps(entry.link)} className={linkClass}>
                              {entry.text}
                            </a>
                          ) : (
                            entry.text
                          )}
                        </td>
                        <td className="w-32 py-3 text-right caps max-sm:hidden">
                          {updateCategoryLabels[entry.category]}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </section>
            ))}
          </div>
        </section>
      </div>
    </Page>
  );
}
