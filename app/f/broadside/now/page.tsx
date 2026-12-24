import type { Metadata } from "next";
import { Galley } from "@/flavors/broadside/components/now/galley";
import { Page } from "@/flavors/broadside/components/site/page";
import { linkClass } from "@/flavors/broadside/components/ui/link-class";
import { pad2 } from "@/flavors/broadside/lib/plates";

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
 * Sheet 05, the stop press: the late column a paper prints in its own box,
 * stamped with the date it was set. What I am on now, as dispatches in
 * ruled columns beside the galley proof of the log's latest lines (pulled
 * out of the press by hand), then the log, each year a large figure in the
 * margin.
 */
export default async function NowPage() {
  const [now, changelog] = await Promise.all([getNow(), getChangelog()]);
  const years = groupByYear(changelog);

  return (
    <Page>
      <div className="mx-auto max-w-[110rem] px-gutter pt-[clamp(1rem,0.5rem+2vw,2.5rem)]">
        <section
          aria-labelledby="now-heading"
          className="relative border-[3px] border-ink p-[clamp(1rem,0.5rem+2vw,2.5rem)]"
        >
          <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-6 border-b-[6px] border-double border-ink pb-5">
            <div>
              <p className="meta text-ink">Sheet 05 · Stop press</p>
              <h1
                id="now-heading"
                className="mt-2 text-[clamp(4.5rem,1rem+13vw,14rem)] leading-[0.8] [font-stretch:62%]"
              >
                {page.title}
              </h1>
            </div>
            <p className="stamp">
              <span className="block meta text-on-signal">Set on</span>
              <time
                dateTime={now.updatedAt}
                className="block font-display text-[clamp(1.25rem,1rem+0.9vw,1.875rem)] leading-none font-extrabold"
              >
                {formatDate(now.updatedAt)}
              </time>
            </p>
          </div>
          <p className="mt-4 max-w-[48ch] serif text-[clamp(1.25rem,1rem+0.8vw,1.75rem)] text-soft">
            {page.description}
          </p>
          <div className="mt-8 grid gap-x-10 gap-y-10 lg:grid-cols-[minmax(0,1fr)_minmax(17rem,23rem)]">
            <ol className="grid content-start gap-y-8 md:grid-cols-3 md:divide-x md:divide-line-strong">
              {now.items.map((item, i) => (
                <li
                  key={item.text}
                  className="md:px-6 md:first:pl-0 md:last:pr-0"
                >
                  <span
                    aria-hidden
                    className="block font-display text-[3.5rem] leading-none font-extrabold text-signal-ink [font-stretch:60%]"
                  >
                    {pad2(i + 1)}
                  </span>
                  <p className="mt-3 text-[clamp(1.1875rem,1rem+0.5vw,1.4375rem)] leading-[1.3] font-medium">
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
            <Galley entries={changelog} />
          </div>
        </section>

        <section
          id="log"
          aria-labelledby="log-heading"
          className="mt-[clamp(3rem,2rem+4vw,6rem)] scroll-mt-8"
        >
          <div className="flex flex-wrap items-baseline justify-between gap-x-8 gap-y-3 border-b-2 border-ink pb-3">
            <h2 id="log-heading" className="text-h3">
              The log <em>since {years.at(-1)?.year}</em>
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
          {years.map((year) => (
            <section
              key={year.year}
              aria-labelledby={`log-${year.year}`}
              className="grid gap-x-10 border-b border-line-strong md:grid-cols-[minmax(10rem,18rem)_minmax(0,1fr)] print:block"
            >
              <h3
                id={`log-${year.year}`}
                className="scroll-mt-24 pt-4 font-display text-[clamp(3rem,1.5rem+5vw,7rem)] leading-[0.85] [font-stretch:60%] md:sticky md:top-20 md:self-start print:static print:break-after-avoid print:text-[2.5rem]"
              >
                {year.year}
              </h3>
              <ol className="pb-4 md:columns-2 md:gap-10 md:pt-4">
                {year.entries.map((entry) => (
                  <li
                    key={entry.id}
                    className="break-inside-avoid border-b border-line py-4 last:border-b-0"
                  >
                    <p className="flex items-baseline justify-between gap-4 meta">
                      <time dateTime={entry.date} className="text-ink">
                        {formatShortDate(entry.date)}
                      </time>
                      <span>{updateCategoryLabels[entry.category]}</span>
                    </p>
                    <p className="mt-1.5 leading-snug">
                      {entry.link ? (
                        <a {...hrefProps(entry.link)} className={linkClass}>
                          {entry.text}
                        </a>
                      ) : (
                        entry.text
                      )}
                    </p>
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
