import type { Metadata } from "next";
import { Page } from "@/flavors/almanac/components/site/page";
import { Container } from "@/flavors/almanac/components/ui/container";
import { linkClass } from "@/flavors/almanac/components/ui/link-class";
import { PageHeader } from "@/flavors/almanac/components/ui/page-header";
import { SectionHead } from "@/flavors/almanac/components/ui/section-head";
import { pad2 } from "@/flavors/almanac/lib/almanac";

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

/** The observing log: what is under observation now, then every dated entry, by year. */
export default async function NowPage() {
  const [now, changelog] = await Promise.all([getNow(), getChangelog()]);
  const years = groupByYear(changelog);

  return (
    <Page>
      <PageHeader
        href="/now"
        title={page.title}
        lede={page.description}
        meta={[
          { label: "Last observed", value: formatDate(now.updatedAt) },
          { label: "Log entries", value: String(changelog.length) },
        ]}
      />

      <Container
        as="section"
        aria-labelledby="tonight-heading"
        className="mt-section"
      >
        <SectionHead
          id="tonight-heading"
          kicker="Under observation"
          title="This season"
        />
        <ol className="mt-4 grid gap-x-14 sm:grid-cols-2">
          {now.items.map((item, i) => (
            <li
              key={item.text}
              className="grid grid-cols-[3rem_minmax(0,1fr)] items-baseline gap-3 border-b border-line py-5"
            >
              <span aria-hidden className="mono text-faint">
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
      </Container>

      <Container
        as="section"
        id="log"
        aria-labelledby="log-heading"
        className="mt-section scroll-mt-8"
      >
        <SectionHead
          id="log-heading"
          kicker="Dated entries, by year"
          title="Log"
          action={
            <nav aria-label="Years" className="flex flex-wrap gap-x-4">
              {years.map((year) => (
                <a
                  key={year.year}
                  href={`#log-${year.year}`}
                  className={`inline-flex min-h-11 items-center figures ${linkClass}`}
                >
                  {year.year}
                </a>
              ))}
            </nav>
          }
        />
        <div>
          {years.map((year) => (
            <section
              key={year.year}
              aria-labelledby={`log-${year.year}`}
              className="grid gap-x-8 border-b border-ink md:grid-cols-[9rem_minmax(0,1fr)]"
            >
              <h3
                id={`log-${year.year}`}
                className="scroll-mt-8 pt-4 text-h3 figures"
              >
                {year.year}
              </h3>
              <ol>
                {year.entries.map((entry) => (
                  <li
                    key={entry.id}
                    className="grid gap-x-6 gap-y-1 border-b border-line py-4 last:border-b-0 sm:grid-cols-[6.5rem_minmax(0,1fr)_8rem] sm:items-baseline"
                  >
                    <time dateTime={entry.date} className="mono text-ink">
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
                    <span className="caps sm:text-right">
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
