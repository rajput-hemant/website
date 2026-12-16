import type { Metadata } from "next";
import { Bench } from "@/flavors/lens/components/bench/bench";
import { Page } from "@/flavors/lens/components/site/page";
import { Container } from "@/flavors/lens/components/ui/container";
import { linkClass } from "@/flavors/lens/components/ui/link-class";
import { PageHeader } from "@/flavors/lens/components/ui/page-header";
import { SectionHead } from "@/flavors/lens/components/ui/section-head";
import { pad2 } from "@/flavors/lens/lib/optics";
import { pageView } from "@/flavors/lens/lib/views";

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

/** The bench log: what is in focus now, then every dated entry, by year. */
export default async function NowPage() {
  const [now, changelog] = await Promise.all([getNow(), getChangelog()]);
  const years = groupByYear(changelog);

  return (
    <Page>
      <PageHeader
        plate="05"
        kicker="Log"
        title={page.title}
        lede={page.description}
        meta={[
          { label: "Updated", value: formatDate(now.updatedAt) },
          { label: "Entries", value: String(changelog.length) },
        ]}
        bench={
          <Bench
            route="now"
            className="size-full"
            plate={pageView({
              id: "now",
              kicker: "Plate 05 · Log",
              title: page.title,
              left: `Updated ${formatShortDate(now.updatedAt)}`,
              right: `${changelog.length} entries`,
            })}
          />
        }
      />

      <Container
        as="section"
        aria-labelledby="focus-heading"
        className="mt-section"
      >
        <SectionHead id="focus-heading" kicker="In focus" title="Now" />
        <ol className="grid gap-x-12 sm:grid-cols-2">
          {now.items.map((item, i) => (
            <li
              key={item.text}
              className="grid grid-cols-[2.5rem_minmax(0,1fr)] items-baseline gap-3 border-b border-line py-6"
            >
              <span aria-hidden className="micro">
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
        className="mt-section scroll-mt-8 pb-section"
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
                  className={`inline-flex min-h-11 items-center figure text-sm ${linkClass}`}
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
              className="grid gap-x-6 border-b border-line md:grid-cols-[10rem_minmax(0,1fr)]"
            >
              <h3
                id={`log-${year.year}`}
                className="scroll-mt-8 pt-5 text-h3 font-light"
              >
                {year.year}
              </h3>
              <ol>
                {year.entries.map((entry) => (
                  <li
                    key={entry.id}
                    className="grid gap-x-5 gap-y-1 border-b border-line py-4 last:border-b-0 sm:grid-cols-[6rem_minmax(0,1fr)_7rem] sm:items-baseline"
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
        </div>
      </Container>
    </Page>
  );
}
