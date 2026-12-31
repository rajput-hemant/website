import type { Metadata } from "next";
import { Chime } from "@/flavors/equipoise/components/objects/chime";
import { ChimeSound } from "@/flavors/equipoise/components/objects/chime-sound";
import { Page } from "@/flavors/equipoise/components/site/page";
import { linkClass } from "@/flavors/equipoise/components/ui/link-class";
import { Pinned } from "@/flavors/equipoise/components/wall/pinned";
import { pad2, plural } from "@/flavors/equipoise/lib/collection";
import { cssVars } from "@/flavors/equipoise/lib/utils";
import { pinning } from "@/flavors/equipoise/lib/wall";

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

/** How far the line sags at its middle, in rem, and how far a sheet may hang. */
const SAG = 2.5;

/**
 * In the studio: what is in hand hangs on the drying line, each sheet
 * pegged where the wire sags to (a parabola, deepest in the middle); on a
 * phone the line runs sideways and scrolls under the finger. Below it, the
 * day book: every dated entry, by year, in pencil on ruled paper.
 */
export default async function NowPage() {
  const [now, changelog] = await Promise.all([getNow(), getChangelog()]);
  const years = groupByYear(changelog);
  const count = now.items.length;

  return (
    <Page>
      <div className="eq-wall">
        <div className="mx-auto max-w-[96rem] px-gutter pt-[clamp(2rem,1.5rem+2.5vw,4.5rem)]">
          <div className="grid gap-x-12 gap-y-4 lg:grid-cols-12">
            <div className="lg:col-span-6">
              <p className="label">In the studio · the drying line</p>
              <h1 className="mt-5 text-title">{page.title}</h1>
            </div>
            <div className="self-end lg:col-span-6 lg:col-start-7">
              <div className="flex items-end gap-y-6 max-sm:flex-col max-sm:items-start">
                {count > 0 ? (
                  <div className="flex shrink-0 flex-col items-center px-16 max-sm:order-last max-sm:self-center">
                    <Chime lines={now.items.map((item) => item.text)} />
                    <p className="mt-2" data-print="hide">
                      <ChimeSound />
                    </p>
                  </div>
                ) : null}
                <div>
                  <p className="max-w-[40ch] text-lead text-soft">
                    {page.description}
                  </p>
                  <p className="mt-3 caption text-soft">
                    {plural(count, "thing")} in hand, updated{" "}
                    {formatDate(now.updatedAt)}.
                  </p>
                  {count > 0 ? (
                    <p className="mt-3 max-w-[40ch] text-sm text-soft">
                      The chime hangs one tube for each, cut to the length of
                      its line: the longer the line, the lower the note.
                      <span data-print="hide">
                        {" "}
                        <span className="hidden fine:inline">
                          Press a tube, or draw the pointer across with the
                          button held, to ring it; just passing over only sets
                          it swinging.
                        </span>
                        <span className="fine:hidden">
                          Run a finger across it, or tap a tube, to ring it.
                        </span>
                        <span className="hidden motion:inline">
                          {" "}
                          Its sheet on the line swings with it.
                        </span>
                      </span>
                    </p>
                  ) : null}
                </div>
              </div>
            </div>
          </div>
        </div>

        <section aria-labelledby="hand-heading" className="eq-line-wrap mt-10">
          <h2 id="hand-heading" className="sr-only">
            In hand
          </h2>
          <div
            className="eq-line"
            role="region"
            tabIndex={0}
            aria-label="In hand, on the line"
          >
            <div className="eq-line-track">
              <svg
                aria-hidden
                focusable="false"
                className="eq-line-wire"
                viewBox="0 0 100 10"
                preserveAspectRatio="none"
              >
                <path d="M0 1 Q50 19 100 1" vectorEffect="non-scaling-stroke" />
              </svg>
              <ol className="eq-line-items">
                {now.items.map((item, i) => {
                  const t = count > 0 ? (i + 0.5) / count : 0.5;
                  const sag = SAG * 4 * t * (1 - t);
                  const { tilt } = pinning(`now:${i}:${item.text}`);
                  return (
                    <li
                      key={item.text}
                      style={cssVars({
                        "--sag": `${sag.toFixed(3)}rem`,
                        "--tilt": `${tilt}deg`,
                      })}
                      className="eq-line-item"
                    >
                      <span aria-hidden className="eq-peg" />
                      <div className="eq-paper eq-line-sheet">
                        <span aria-hidden className="label figures">
                          {pad2(i + 1)}
                        </span>
                        <p className="mt-3 text-lead leading-snug">
                          {item.link ? (
                            <a {...hrefProps(item.link)} className={linkClass}>
                              {item.text}
                            </a>
                          ) : (
                            item.text
                          )}
                        </p>
                      </div>
                    </li>
                  );
                })}
              </ol>
            </div>
          </div>
        </section>
      </div>

      <section
        id="log"
        aria-labelledby="log-heading"
        className="mx-auto mt-section max-w-[96rem] scroll-mt-8 px-gutter"
      >
        <div className="grid gap-x-12 gap-y-6 lg:grid-cols-12">
          <div className="lg:col-span-3">
            <div className="lg:sticky lg:top-8">
              <h2 id="log-heading" className="caption text-h2">
                Day book
              </h2>
              <p className="mt-3 text-sm text-soft">
                {plural(changelog.length, "dated entry", "dated entries")}, by
                year.
              </p>
              <nav
                aria-label="Years"
                className="mt-4 flex flex-wrap gap-x-4 lg:grid"
              >
                {years.map((year) => (
                  <a
                    key={year.year}
                    href={`#log-${year.year}`}
                    className={`inline-flex min-h-11 items-center font-medium figures ${linkClass}`}
                  >
                    {year.year}
                  </a>
                ))}
              </nav>
            </div>
          </div>
          <Pinned
            id="day-book"
            className="eq-paper eq-ledger lg:col-span-8 lg:col-start-5"
          >
            {years.map((year) => (
              <section key={year.year} aria-labelledby={`log-${year.year}`}>
                <h3
                  id={`log-${year.year}`}
                  className="scroll-mt-8 caption text-h3 figures"
                >
                  {year.year}
                </h3>
                <ol>
                  {year.entries.map((entry) => (
                    <li key={entry.id}>
                      <time dateTime={entry.date} className="caption figures">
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
          </Pinned>
        </div>
      </section>
    </Page>
  );
}
