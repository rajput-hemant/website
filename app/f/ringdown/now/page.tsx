import type { Metadata } from "next";
import { Page } from "@/flavors/ringdown/components/site/page";
import { linkClass } from "@/flavors/ringdown/components/ui/link-class";
import { pad2 } from "@/flavors/ringdown/lib/collection";
import { oscillogram } from "@/flavors/ringdown/lib/harmonograph/envelope";
import { figureFor, trace } from "@/flavors/ringdown/lib/harmonograph/figure";
import { figurePath } from "@/flavors/ringdown/lib/harmonograph/path";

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

/** A year's swing, set upright beside its entries: it dies down the page. */
function YearTrace({ year, entries }: { year: string; entries: number }) {
  const f = figureFor(
    {
      slug: `log-${year}`,
      name: year,
      status: "maintained",
      year: Number(year),
      stack: entries,
      featured: false,
    },
    0,
    Number(year)
  );
  const W = 400;
  const H = 40;
  return (
    <span aria-hidden className="rd-log-trace">
      <svg
        viewBox={`0 0 ${H} ${W}`}
        preserveAspectRatio="none"
        focusable="false"
      >
        <g transform={`translate(${H} 0) rotate(90)`}>
          <path d={oscillogram({ ...f, swings: 14 }, W, H, 24)} />
        </g>
      </svg>
    </span>
  );
}

/**
 * On the bench: the pen is down. What is in hand now is the card on the
 * table, a figure part drawn with its notes numbered under it; the log is
 * the swing record, year by year, each year's trace dying down the page
 * beside its dated entries.
 */
export default async function NowPage() {
  const [now, changelog] = await Promise.all([getNow(), getChangelog()]);
  const years = groupByYear(changelog);
  const bench = figureFor(
    {
      slug: `now-${now.updatedAt}`,
      name: "On the bench",
      status: "active",
      year: null,
      stack: now.items.length,
      featured: true,
    },
    0,
    null
  );

  return (
    <Page>
      <div className="rd-now">
        <header className="rd-now-head">
          <p className="label">Part VI · On the bench · The pen is down</p>
          <h1 className="rd-now-title">{page.title}</h1>
          <p className="rd-now-lede">{page.description}</p>
        </header>

        <section aria-labelledby="hand-heading" className="rd-bench">
          <figure className="rd-bench-card">
            <span className="rd-sheet relative block aspect-square">
              <svg
                viewBox="-116 -116 232 232"
                aria-hidden
                focusable="false"
                className="rd-bench-figure absolute inset-[7%] block size-[86%]"
              >
                <path d={figurePath(trace(bench))} className="rd-ink" />
              </svg>
              <span aria-hidden className="rd-plate-number">
                In hand
              </span>
            </span>
            <figcaption className="mt-3 label">
              The card on the table · {formatDate(now.updatedAt)}
            </figcaption>
          </figure>
          <div className="rd-bench-notes">
            <h2 id="hand-heading" className="rd-now-h2">
              In hand
            </h2>
            <ol className="rd-bench-list">
              {now.items.map((item, i) => (
                <li key={item.text}>
                  <span aria-hidden className="rd-bench-num">
                    {i + 1}
                  </span>
                  <p>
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
            <p className="mt-6 text-sm text-soft">
              Set down {formatDate(now.updatedAt)}.
            </p>
          </div>
        </section>

        <section
          id="log"
          aria-labelledby="log-heading"
          className="rd-log scroll-mt-8"
        >
          <div className="rd-log-head">
            <h2 id="log-heading" className="rd-now-h2">
              The swing record
            </h2>
            <nav aria-label="Years" className="flex flex-wrap gap-x-5">
              {years.map((year) => (
                <a
                  key={year.year}
                  href={`#log-${year.year}`}
                  className={`inline-flex min-h-11 min-w-11 items-center justify-center font-medium figures ${linkClass}`}
                >
                  {year.year}
                </a>
              ))}
            </nav>
          </div>
          {years.map((year) => (
            <section
              key={year.year}
              aria-labelledby={`log-${year.year}`}
              className="rd-log-year"
            >
              <h3 id={`log-${year.year}`} className="rd-log-yearnum figures">
                {year.year}
              </h3>
              <YearTrace year={year.year} entries={year.entries.length} />
              <ol className="rd-log-entries">
                {year.entries.map((entry, i) => (
                  <li key={entry.id} className="rd-log-entry">
                    <span aria-hidden className="rd-log-n figures">
                      {pad2(year.entries.length - i)}
                    </span>
                    <time dateTime={entry.date} className="rd-log-date figures">
                      {formatShortDate(entry.date)}
                    </time>
                    <p className="rd-log-text">
                      {entry.link ? (
                        <a {...hrefProps(entry.link)} className={linkClass}>
                          {entry.text}
                        </a>
                      ) : (
                        entry.text
                      )}
                    </p>
                    <span className="rd-log-cat label">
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
