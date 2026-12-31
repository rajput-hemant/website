import type { Metadata } from "next";
import { NowItem } from "@/flavors/press/components/now/now-item";
import {
  FountainPoster,
  YearsPoster,
} from "@/flavors/press/components/scene/view-posters";
import { ViewSlot } from "@/flavors/press/components/scene/view-slot";
import { InnerSheet } from "@/flavors/press/components/sheet/inner-sheet";
import { SheetHead } from "@/flavors/press/components/sheet/sheet-head";
import { Page } from "@/flavors/press/components/site/page";
import {
  FOUNTAIN_SPAN,
  fountainKeys,
  keyOf,
} from "@/flavors/press/lib/fountain";
import { VIEW, viewData } from "@/flavors/press/lib/scene/views";

import { sitePage } from "@/content/site";
import { getChangelog, getNow } from "@/lib/data";
import { groupByYear } from "@/lib/data/group-by-year";
import { updateCategoryLabels } from "@/lib/data/labels";
import { formatDate, formatShortDate } from "@/lib/format";
import { pageMetadata } from "@/lib/metadata";
import { pad2 } from "@/lib/pad2";
import { hrefProps } from "@/lib/safe-href";

const page = sitePage("/now");

export function generateMetadata(): Promise<Metadata> {
  return pageMetadata(page);
}

/** Slips clipped on by hand: never quite square. */
const SLANT = [-0.8, 0.6, -0.3, 0.9, -0.6];

const linkClass =
  "underline decoration-pink decoration-2 underline-offset-[0.22em] fine:hover:decoration-blue";

/** The latest proof, in yellow, then every earlier correction to the job, by year. */
export default async function NowPage() {
  const [now, changelog] = await Promise.all([getNow(), getChangelog()]);
  const years = groupByYear(changelog);
  const keys = fountainKeys(now.items.length);

  return (
    <Page>
      <InnerSheet
        route="now"
        sheet={6}
        head={
          <SheetHead
            sheet={6}
            job="Latest proof"
            title={page.title}
            lede={page.description}
            facts={[
              { label: "Proofed", value: formatDate(now.updatedAt) },
              { label: "Log entries", value: changelog.length },
            ]}
          />
        }
      >
        <section aria-labelledby="current-heading" className="mt-12">
          <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-2 border-b border-ink pb-2">
            <h2 id="current-heading" className="text-h2">
              On press now
            </h2>
            <p className="slug">
              Make-ready slips &nbsp;/&nbsp; P3 marks what is current
            </p>
          </div>
          {/* The P3 fountain across the row: a key a slip, opened by its slip. */}
          <figure className="mt-6 mb-0" data-print="hide">
            <ViewSlot
              id={VIEW.fountain}
              data={viewData<typeof VIEW.fountain>({
                items: now.items.length,
              })}
              className="h-24 w-full sm:h-28"
              poster={<FountainPoster items={now.items.length} />}
            />
            <ol
              aria-hidden
              className="mx-auto mt-1 grid slug"
              style={{
                width: `${FOUNTAIN_SPAN * 100}%`,
                gridTemplateColumns: `repeat(${keys}, minmax(0, 1fr))`,
              }}
            >
              {Array.from({ length: keys }, (_, k) => (
                <li key={k} className="text-center text-ink!">
                  Key {pad2(k + 1)}
                </li>
              ))}
            </ol>
            <figcaption className="mt-2 slug">
              Fig. 1 &nbsp;The P3 fountain: a key a slip, the duct filled a step
              a slip. Point at a slip to open its key
            </figcaption>
          </figure>
          <ol className="mt-8 grid gap-x-6 gap-y-8 sm:grid-cols-2 xl:grid-cols-3">
            {now.items.map((item, i) => (
              <li
                key={item.text}
                data-scene-item={`now:${i}`}
                className="slip"
                style={{ rotate: `${SLANT[i % SLANT.length]}deg` }}
              >
                <span aria-hidden className="slip-clip" />
                <span className="slug text-ink!">
                  Slip {pad2(i + 1)} &nbsp;/&nbsp; key{" "}
                  {pad2(keyOf(i, now.items.length) + 1)}
                </span>
                <p className="mt-2 text-[clamp(1.125rem,1rem+0.4vw,1.375rem)] leading-snug">
                  <NowItem item={item} />
                </p>
              </li>
            ))}
          </ol>
        </section>

        <section
          id="log"
          aria-labelledby="log-heading"
          className="mt-part scroll-mt-8"
        >
          <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-2 border-b border-ink pb-2">
            <h2 id="log-heading" className="text-h2">
              Log
            </h2>
            <p className="slug">Corrections to the job, a sheet a year</p>
          </div>
          <div className="mt-6 grid gap-x-10 gap-y-6 lg:grid-cols-[10rem_minmax(0,1fr)]">
            <div className="lg:sticky lg:top-8 lg:self-start">
              {/* The years are the way through the log. */}
              <nav aria-label="Years">
                <ul className="flex flex-wrap gap-x-5 lg:grid lg:gap-0">
                  {years.map((year) => (
                    <li key={year.year}>
                      <a href={`#log-${year.year}`} className="year-tab">
                        {year.year}
                        <span className="slug">
                          {year.entries.length}{" "}
                          {year.entries.length === 1 ? "entry" : "entries"}
                        </span>
                      </a>
                    </li>
                  ))}
                </ul>
              </nav>
              {/* One sheet per year, fanning open as the log is read. */}
              <ViewSlot
                id={VIEW.years}
                data={viewData<typeof VIEW.years>({ years: years.length })}
                className="mt-4 h-28 w-full max-lg:hidden"
                poster={<YearsPoster years={years.length} />}
              />
            </div>
            <div data-scene-section className="grid gap-6">
              {years.map((year) => (
                <section
                  key={year.year}
                  aria-labelledby={`log-${year.year}`}
                  className="log-sheet"
                >
                  <h3
                    id={`log-${year.year}`}
                    className="flex scroll-mt-8 items-baseline justify-between gap-4 text-h3 tracking-[-0.02em]"
                  >
                    {year.year}
                    <span className="slug">Make-ready sheet</span>
                  </h3>
                  <ol className="mt-3">
                    {year.entries.map((entry) => (
                      <li
                        key={entry.id}
                        className="grid gap-x-5 gap-y-1 border-t border-rule py-3.5 sm:grid-cols-[6rem_minmax(0,1fr)_7rem] sm:items-baseline"
                      >
                        <time dateTime={entry.date} className="slug text-ink!">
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
                        <span className="slug sm:text-right">
                          {updateCategoryLabels[entry.category]}
                        </span>
                      </li>
                    ))}
                  </ol>
                </section>
              ))}
            </div>
          </div>
        </section>
      </InnerSheet>
    </Page>
  );
}
