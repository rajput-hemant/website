import type { Metadata } from "next";
import { Page } from "@/flavors/runout/components/site/page";
import { linkClass } from "@/flavors/runout/components/ui/link-class";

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

const ROWS = ["A", "B", "C", "D", "E", "F", "G", "H"];

/**
 * Now playing, as a jukebox: what is on now is the selection, one title
 * strip each with its button code; below the glass, the play log, every
 * dated entry by year, as the machine's ledger.
 */
export default async function NowPage() {
  const [now, changelog] = await Promise.all([getNow(), getChangelog()]);
  const years = groupByYear(changelog);

  return (
    <Page>
      <div className="mx-auto w-full max-w-[96rem] px-gutter pt-[clamp(1.5rem,1rem+2vw,3rem)]">
        <section aria-labelledby="now-heading" className="jukebox">
          <div className="jukebox-crown">
            <p className="mono">
              Selection updated{" "}
              <time dateTime={now.updatedAt}>{formatDate(now.updatedAt)}</time>
            </p>
            <h1 id="now-heading" className="text-title">
              Now playing
            </h1>
            <p className="max-w-[40ch] text-soft">{page.description}</p>
          </div>
          <ol className="strips">
            {now.items.map((item, i) => (
              <li key={item.text} className="strip">
                <span aria-hidden className="strip-code">
                  {ROWS[Math.floor(i / 2) % ROWS.length]}
                  {(i % 2) + 1}
                </span>
                <p className="strip-title">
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
          className="ledger scroll-mt-8"
        >
          <div className="ledger-head">
            <h2 id="log-heading" className="text-h2">
              Play log
            </h2>
            <p className="mono">
              {changelog.length} {changelog.length === 1 ? "entry" : "entries"}
            </p>
            <nav aria-label="Years in the log" className="ledger-years">
              {years.map((year) => (
                <a key={year.year} href={`#log-${year.year}`} className="mono">
                  {year.year}
                </a>
              ))}
            </nav>
          </div>
          {years.map((year) => (
            <section
              key={year.year}
              aria-labelledby={`log-${year.year}`}
              className="ledger-year"
            >
              <h3 id={`log-${year.year}`} className="ledger-year-title">
                {year.year}
              </h3>
              <ol>
                {year.entries.map((entry) => (
                  <li key={entry.id} className="ledger-row">
                    <time dateTime={entry.date} className="mono">
                      {formatShortDate(entry.date)}
                    </time>
                    <p>
                      {entry.link ? (
                        <a {...hrefProps(entry.link)} className={linkClass}>
                          {entry.text}
                        </a>
                      ) : (
                        entry.text
                      )}
                    </p>
                    <span className="mono">
                      {updateCategoryLabels[entry.category]}
                    </span>
                  </li>
                ))}
              </ol>
            </section>
          ))}
        </section>
      </div>
    </Page>
  );
}
