import type { Metadata } from "next";
import { Endpaper } from "@/flavors/ebru/components/book/endpaper";
import { Page } from "@/flavors/ebru/components/site/page";
import { linkClass } from "@/flavors/ebru/components/ui/link-class";
import { pad2 } from "@/flavors/ebru/lib/collection";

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

/**
 * Now as the bench: what is in hand is a row of tickets pinned along a
 * marbled board, and the log is the bench book, a ledger kept by year with
 * its years as thumb tabs down the margin.
 */
export default async function NowPage() {
  const [now, changelog] = await Promise.all([getNow(), getChangelog()]);
  const years = groupByYear(changelog);

  return (
    <Page>
      <div className="eb-figure pt-[clamp(1.5rem,0.5rem+3vw,3.5rem)]">
        <header className="grid gap-x-12 gap-y-4 md:grid-cols-[minmax(0,1fr)_auto] md:items-end">
          <div>
            <p className="label">On the bench</p>
            <h1 className="mt-4 text-title">{page.title}</h1>
            <p className="mt-4 max-w-[44ch] text-soft">{page.description}</p>
          </div>
          <p className="label md:text-right">
            Updated{" "}
            <time dateTime={now.updatedAt}>{formatDate(now.updatedAt)}</time>
          </p>
        </header>

        <section aria-labelledby="hand-heading" className="eb-bench mt-12">
          <Endpaper binding="now" className="eb-bench-board" />
          <h2 id="hand-heading" className="sr-only">
            In hand
          </h2>
          <ol className="eb-bench-tickets">
            {now.items.map((item, i) => (
              <li key={item.text} className="eb-bench-ticket">
                <span className="eb-ticket-no">In hand, {pad2(i + 1)}</span>
                <p className="mt-1.5 text-lead leading-snug">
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
        </section>

        <section
          id="log"
          aria-labelledby="log-heading"
          className="eb-ledger mt-section scroll-mt-8"
        >
          <div className="eb-ledger-margin">
            <h2 id="log-heading" className="text-h2">
              The bench book
            </h2>
            <p className="mt-2 text-sm text-soft">
              {changelog.length} dated entries, newest first.
            </p>
            <nav aria-label="Years" className="eb-tabs mt-6">
              {years.map((year) => (
                <a key={year.year} href={`#log-${year.year}`}>
                  {year.year}
                </a>
              ))}
            </nav>
          </div>
          <div data-scene-section className="min-w-0">
            {years.map((year) => (
              <section
                key={year.year}
                aria-labelledby={`log-${year.year}`}
                className="eb-ledger-year"
              >
                <h3 id={`log-${year.year}`} className="eb-ledger-year-head">
                  {year.year}
                </h3>
                <ol>
                  {year.entries.map((entry) => (
                    <li key={entry.id} className="eb-ledger-row">
                      <time dateTime={entry.date} className="figures">
                        {formatShortDate(entry.date)}
                      </time>
                      <p className="leading-snug">
                        {entry.link ? (
                          <a {...hrefProps(entry.link)} className={linkClass}>
                            {entry.text}
                          </a>
                        ) : (
                          entry.text
                        )}
                      </p>
                      <span className="label">
                        {updateCategoryLabels[entry.category]}
                      </span>
                    </li>
                  ))}
                </ol>
              </section>
            ))}
          </div>
        </section>
      </div>
    </Page>
  );
}
