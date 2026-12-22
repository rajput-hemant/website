import type { Metadata } from "next";
import { BalanceWheel } from "@/flavors/calibre/components/rate/balance-wheel";
import { Timegrapher } from "@/flavors/calibre/components/rate/timegrapher";
import { Page } from "@/flavors/calibre/components/site/page";
import { Container } from "@/flavors/calibre/components/ui/container";
import { linkClass } from "@/flavors/calibre/components/ui/link-class";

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

/**
 * The rate log. What is running now sits beside the balance wheel; the
 * timegrapher reads the whole log as beat marks across the years; then
 * every dated entry, by year.
 */
export default async function NowPage() {
  const [now, changelog] = await Promise.all([getNow(), getChangelog()]);
  const years = groupByYear(changelog);

  return (
    <Page>
      <Container className="pt-10 md:pt-16">
        <div className="grid items-end gap-x-14 gap-y-6 border-b border-line pb-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,28rem)]">
          <div>
            <p className="spec">
              Rate log · regulated {formatDate(now.updatedAt)}
            </p>
            <h1 className="mt-4 font-display text-[clamp(3.25rem,2rem+5vw,7rem)] leading-[0.9]">
              {page.title}
            </h1>
          </div>
          <p className="text-lead text-soft">{page.description}</p>
        </div>
      </Container>

      <Container
        as="section"
        aria-labelledby="line-heading"
        className="mt-14 md:mt-20"
      >
        <div className="grid items-center gap-x-14 gap-y-8 md:grid-cols-[minmax(0,16rem)_minmax(0,1fr)]">
          <BalanceWheel className="mx-auto w-44 md:w-full" />
          <div className="max-w-[60ch]">
            <h2
              id="line-heading"
              className="font-display text-[clamp(2rem,1.4rem+2vw,3rem)] leading-none"
            >
              Running <em className="font-display-italic">now</em>
            </h2>
            <ol className="mt-6">
              {now.items.map((item, i) => (
                <li
                  key={item.text}
                  className="grid grid-cols-[3rem_minmax(0,1fr)] items-baseline gap-3 border-b border-line py-4"
                >
                  <span
                    aria-hidden
                    className="numeral-italic text-[1.5rem] text-soft"
                  >
                    {pad2(i + 1)}
                  </span>
                  <p className="text-lead">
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
          </div>
        </div>
      </Container>

      <Container
        as="section"
        id="log"
        aria-labelledby="log-heading"
        className="mt-section scroll-mt-20"
      >
        <div className="flex flex-wrap items-baseline justify-between gap-4 border-b border-line-strong pb-4">
          <h2
            id="log-heading"
            className="font-display text-[clamp(2rem,1.4rem+2vw,3rem)] leading-none"
          >
            The <em className="font-display-italic">log</em>
          </h2>
          <nav aria-label="Years" className="flex flex-wrap gap-x-4">
            {years.map((year) => (
              <a
                key={year.year}
                href={`#log-${year.year}`}
                className={`inline-flex min-h-11 items-center font-medium ${linkClass}`}
              >
                {year.year}
              </a>
            ))}
          </nav>
        </div>
        {changelog.length > 0 ? (
          <Timegrapher
            entries={changelog}
            order={Object.keys(updateCategoryLabels)}
            labels={updateCategoryLabels}
            className="mt-8 mb-12"
          />
        ) : null}
        <div data-scene-section>
          {years.map((year) => (
            <section
              key={year.year}
              aria-labelledby={`log-${year.year}`}
              className="grid gap-x-6 border-b border-line-strong md:grid-cols-[8rem_minmax(0,1fr)]"
            >
              <h3
                id={`log-${year.year}`}
                className="scroll-mt-24 pt-4 numeral-italic text-[1.75rem]"
              >
                {year.year}
              </h3>
              <ol>
                {year.entries.map((entry) => (
                  <li
                    key={entry.id}
                    id={`entry-${entry.id}`}
                    data-log-entry
                    className="grid scroll-mt-24 gap-x-5 gap-y-1 border-b border-line py-4 last:border-b-0 sm:grid-cols-[6rem_minmax(0,1fr)_7rem] sm:items-baseline"
                  >
                    <time dateTime={entry.date} className="spec text-ink!">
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
                    <span className="spec sm:text-right">
                      {updateCategoryLabels[entry.category]}
                    </span>
                  </li>
                ))}
              </ol>
            </section>
          ))}
        </div>
      </Container>
    </Page>
  );
}
