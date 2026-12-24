import type { Metadata } from "next";
import { Spectroscope } from "@/flavors/lens/components/now/spectroscope";
import { Page } from "@/flavors/lens/components/site/page";
import { linkClass } from "@/flavors/lens/components/ui/link-class";
import { pad2 } from "@/flavors/lens/lib/optics";
import { spectroscope } from "@/flavors/lens/lib/spectroscope";
import { cssVars } from "@/flavors/lens/lib/utils";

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
 * Depth of field: what is in focus now, set large and sharp, then the
 * spectroscope, the log as an emission spectrum, then the log receding
 * year by year. Down the side, a focus scale engraved with the
 * years, and the depth-of-field bracket that slides along it as you read
 * (a scroll-driven animation, so nothing runs while the page is still).
 */
export default async function NowPage() {
  const [now, changelog] = await Promise.all([getNow(), getChangelog()]);
  const years = groupByYear(changelog);
  const scope = spectroscope(changelog, now);

  return (
    <Page>
      <header className="mx-auto max-w-[100rem] px-gutter pt-[clamp(2.5rem,1rem+5vw,6rem)]">
        <p className="micro">
          <span className="text-ink">Plate 05</span> · Depth of field · updated{" "}
          {formatDate(now.updatedAt)}
        </p>
        <h1 className="mt-5 -ml-[0.05em] text-title">{page.title}</h1>
        <p className="mt-5 max-w-[44ch] text-soft">{page.description}</p>
      </header>

      <div className="dof-layout mx-auto mt-14 max-w-[100rem] px-gutter">
        <aside aria-hidden className="dof">
          <span className="dof-unit micro">Focus</span>
          <ol
            className="dof-marks"
            style={cssVars({ "--marks": String(years.length + 1) })}
          >
            <li style={cssVars({ "--i": "0" })} className="dof-mark">
              <span className="figure">Now</span>
            </li>
            {years.map((year, i) => (
              <li
                key={year.year}
                style={cssVars({ "--i": String(i + 1) })}
                className="dof-mark"
              >
                <span className="figure">{year.year}</span>
              </li>
            ))}
          </ol>
          <span className="dof-bracket" />
        </aside>

        <div className="min-w-0">
          <section aria-labelledby="focus-heading">
            <h2 id="focus-heading" className="micro">
              <span className="text-ink">In focus</span> · {now.items.length}{" "}
              things
            </h2>
            <ol className="mt-4 border-t border-ink">
              {now.items.map((item, i) => (
                <li
                  key={item.text}
                  className="grid grid-cols-[2.5rem_minmax(0,1fr)] items-baseline gap-3 border-b border-line py-6"
                >
                  <span aria-hidden className="micro text-ink">
                    {pad2(i + 1)}
                  </span>
                  <p className="text-[clamp(1.375rem,1rem+1.2vw,2.25rem)] leading-[1.2] font-light tracking-[-0.02em]">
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

          {scope.lines.length > 0 ? (
            <section
              aria-labelledby="scope-heading"
              data-print="hide"
              className="mt-section"
            >
              <div className="flex flex-wrap items-baseline justify-between gap-4">
                <h2 id="scope-heading" className="text-h2">
                  The <em>spectroscope</em>
                </h2>
                <p className="max-w-[46ch] text-sm text-soft">
                  The log as a spectrum: a line at each entry&apos;s date, from
                  violet at the first to red today, where what is in focus
                  stands as a bright triplet. Move the crosshair to read a line.
                </p>
              </div>
              <Spectroscope scope={scope} />
            </section>
          ) : null}

          <section
            id="log"
            aria-labelledby="log-heading"
            className="mt-section scroll-mt-8"
          >
            <div className="flex flex-wrap items-baseline justify-between gap-4">
              <h2 id="log-heading" className="text-h2">
                The <em>log</em>
              </h2>
              <nav aria-label="Years" className="flex flex-wrap gap-x-4">
                {years.map((year) => (
                  <a
                    key={year.year}
                    href={`#log-${year.year}`}
                    className={`inline-flex min-h-11 items-center figure text-sm ${linkClass}`}
                  >
                    {year.year}
                  </a>
                ))}
              </nav>
            </div>
            {years.map((year, depth) => (
              <section
                key={year.year}
                aria-labelledby={`log-${year.year}`}
                className="dof-year mt-10"
                style={cssVars({ "--depth": String(depth) })}
              >
                <h3
                  id={`log-${year.year}`}
                  className="flex scroll-mt-8 items-baseline gap-4 border-b border-ink pb-2 text-h3 font-light"
                >
                  {year.year}
                  <span className="micro">
                    {year.entries.length}{" "}
                    {year.entries.length === 1 ? "entry" : "entries"}
                  </span>
                </h3>
                <ol>
                  {year.entries.map((entry) => (
                    <li
                      key={entry.id}
                      className="grid gap-x-5 gap-y-1 border-b border-line py-4 sm:grid-cols-[6rem_minmax(0,1fr)_7rem] sm:items-baseline"
                    >
                      <time dateTime={entry.date} className="micro text-ink!">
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
                      <span className="micro sm:text-right">
                        {updateCategoryLabels[entry.category]}
                      </span>
                    </li>
                  ))}
                </ol>
              </section>
            ))}
          </section>
        </div>
      </div>
    </Page>
  );
}
