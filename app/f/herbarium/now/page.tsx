import type { Metadata } from "next";
import { SeedTray } from "@/flavors/herbarium/components/now/seed-tray";
import { Page } from "@/flavors/herbarium/components/site/page";
import { Sprig } from "@/flavors/herbarium/components/specimen/sprig";
import { linkClass } from "@/flavors/herbarium/components/ui/link-class";
import { loadCollection } from "@/flavors/herbarium/lib/collection";
import { monthOf, trayOf } from "@/flavors/herbarium/lib/tray";
import { cssVars } from "@/flavors/herbarium/lib/utils";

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
 * This season: what is sown now, each item a seed packet on the bench (its
 * flap lifts when you point at it), the collection's newest sheet laid by
 * the heading, the seed tray (every ledger entry sown in the month it was
 * entered, the season turned back with its scrubber), then the accessions
 * ledger, every dated
 * entry ruled in by year, the newest year first.
 */
export default async function NowPage() {
  const [now, changelog, { sheets }] = await Promise.all([
    getNow(),
    getChangelog(),
    loadCollection(),
  ]);
  // The collection is catalogued oldest first: its last sheet is the newest.
  const newest = sheets.at(-1);
  const years = groupByYear(changelog);
  const noted = formatDate(now.updatedAt);
  const tray = trayOf(changelog, now.updatedAt);

  return (
    <Page>
      <div className="mx-auto w-full max-w-[96rem] px-gutter pt-[clamp(1.75rem,1rem+2.5vw,3.5rem)]">
        <div className="grid gap-x-10 gap-y-6 md:grid-cols-[minmax(0,52rem)_auto] md:items-end md:justify-between">
          <header>
            <p className="label">This season &middot; noted {noted}</p>
            <h1 className="mt-4 text-title">
              Sown <em>this season</em>
            </h1>
            <p className="mt-4 max-w-[46ch] text-lead text-soft">
              {page.description}
            </p>
          </header>
          {newest ? (
            <Sprig
              sheet={newest}
              note="Last pressed"
              className="max-md:hidden"
            />
          ) : null}
        </div>

        <section aria-labelledby="packets-heading" className="mt-10">
          <h2 id="packets-heading" className="sr-only">
            On the bench now
          </h2>
          <ol className="packets">
            {now.items.map((item, i) => (
              <li
                key={item.text}
                className="seed-packet"
                style={cssVars({
                  "--tilt": `${[-1.6, 1.2, -0.6, 1.8][i % 4]}deg`,
                })}
              >
                <span aria-hidden className="seed-packet__flap" />
                <p className="seed-packet__band">
                  <span>No. {String(i + 1).padStart(2, "0")}</span>
                  <span>Sown {noted}</span>
                </p>
                <p className="seed-packet__text">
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

        {tray.cells.length > 0 ? (
          <section
            aria-labelledby="tray-heading"
            className="tray-section mt-section"
          >
            <div className="grid gap-x-10 gap-y-3 lg:grid-cols-[minmax(0,1fr)_minmax(0,24rem)] lg:items-end">
              <div>
                <p className="label">
                  {tray.cells.length} sown since{" "}
                  {tray.cells[0]?.date.slice(0, 4)}
                </p>
                <h2 id="tray-heading" className="mt-3 text-h2">
                  The seed <em>tray</em>
                </h2>
              </div>
              <p className="text-sm text-soft">
                Every entry in the ledger is sown in its own cell in the month
                it was made, and has grown since. Turn the season back to see
                the tray as it stood.
              </p>
            </div>
            <div className="mt-6">
              <SeedTray tray={tray} />
            </div>
          </section>
        ) : null}

        <section
          id="log"
          aria-labelledby="log-heading"
          className="mt-section scroll-mt-8"
        >
          <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-3">
            <div>
              <p className="label">{changelog.length} entries</p>
              <h2 id="log-heading" className="mt-3 text-h2">
                The accessions <em>ledger</em>
              </h2>
            </div>
            <nav aria-label="Ledger years" className="flex flex-wrap gap-1">
              {years.map((year) => (
                <a
                  key={year.year}
                  href={`#log-${year.year}`}
                  className="ledger-tab figures"
                >
                  {year.year}
                </a>
              ))}
            </nav>
          </div>
          <div className="ledger mt-6">
            {years.map((year) => (
              <section key={year.year} aria-labelledby={`log-${year.year}`}>
                <h3 id={`log-${year.year}`} className="ledger__year figures">
                  {year.year}
                </h3>
                <table className="ledger__table">
                  <caption className="sr-only">Entries in {year.year}</caption>
                  <thead className="sr-only">
                    <tr>
                      <th scope="col">Date</th>
                      <th scope="col">Entry</th>
                      <th scope="col">Kind</th>
                    </tr>
                  </thead>
                  <tbody>
                    {year.entries.map((entry) => (
                      <tr
                        key={entry.id}
                        id={`entry-${entry.id}`}
                        data-sown={monthOf(entry.date) ?? undefined}
                      >
                        <td className="ledger__date">
                          <time dateTime={entry.date}>
                            {formatShortDate(entry.date)}
                          </time>
                        </td>
                        <td>
                          {entry.link ? (
                            <a {...hrefProps(entry.link)} className={linkClass}>
                              {entry.text}
                            </a>
                          ) : (
                            entry.text
                          )}
                        </td>
                        <td className="ledger__kind">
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
