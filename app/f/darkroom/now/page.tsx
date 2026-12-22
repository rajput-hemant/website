import type { Metadata } from "next";
import { DryingLine } from "@/flavors/darkroom/components/now/drying-line";
import { Page } from "@/flavors/darkroom/components/site/page";
import { TitleRow } from "@/flavors/darkroom/components/site/title-row";
import { Container } from "@/flavors/darkroom/components/ui/container";
import { linkClass } from "@/flavors/darkroom/components/ui/link-class";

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
 * The drying line: what's hanging now, clipped to the wire. Below it the
 * archive box, one glassine sleeve per year; the newest is open, the rest
 * are filed shut and open to read.
 */
export default async function NowPage() {
  const [now, changelog] = await Promise.all([getNow(), getChangelog()]);
  const years = groupByYear(changelog);

  return (
    <Page>
      <TitleRow
        frame="▸05"
        kicker="Still wet"
        title={page.title}
        lede={page.description}
        facts={[{ label: "Hung", value: formatDate(now.updatedAt) }]}
      />
      <Container>
        <section aria-labelledby="line-heading" className="mt-12">
          <h2 id="line-heading" className="sr-only">
            On the line now
          </h2>
          <DryingLine items={now.items} />
        </section>

        <section
          id="log"
          aria-labelledby="log-heading"
          className="mt-section scroll-mt-8"
        >
          <div className="flex flex-wrap items-baseline justify-between gap-4 pb-5">
            <h2 id="log-heading" className="text-h2">
              The archive box
            </h2>
            <p className="edge">
              {changelog.length} prints, dry and filed by year
            </p>
          </div>
          <div className="grid gap-3">
            {years.map((year, i) => (
              <details
                key={year.year}
                id={`log-${year.year}`}
                open={i === 0}
                className="archive-sleeve scroll-mt-8 rounded-[2px]"
              >
                <summary
                  data-voice="paper"
                  className="flex min-h-14 items-center gap-4 px-5 py-3"
                >
                  <span aria-hidden className="chev edge text-grease">
                    ▸
                  </span>
                  <span className="text-[1.625rem] leading-none font-bold tracking-[-0.03em]">
                    {year.year}
                  </span>
                  <span className="ml-auto edge">
                    {year.entries.length}{" "}
                    {year.entries.length === 1 ? "print" : "prints"}
                  </span>
                </summary>
                <ol className="px-5 pb-4">
                  {year.entries.map((entry) => (
                    <li
                      key={entry.id}
                      className="grid gap-x-5 gap-y-1 border-t border-line py-3.5 sm:grid-cols-[6rem_minmax(0,1fr)_7rem] sm:items-baseline"
                    >
                      <time dateTime={entry.date} className="edge text-ink!">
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
                      <span className="edge sm:text-right">
                        {updateCategoryLabels[entry.category]}
                      </span>
                    </li>
                  ))}
                </ol>
              </details>
            ))}
          </div>
        </section>
      </Container>
    </Page>
  );
}
