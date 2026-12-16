import type { Metadata } from "next";
import { Page } from "@/flavors/device/components/site/page";
import { PageHeader } from "@/flavors/device/components/site/page-header";
import { Container } from "@/flavors/device/components/ui/container";
import { linkClass } from "@/flavors/device/components/ui/link-class";
import { SectionHead } from "@/flavors/device/components/ui/section-head";
import { pad2 } from "@/flavors/device/lib/product";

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

/** "v2026.12": the firmware version is the date the notes were last flashed. */
const version = (date: string) => `v${date.slice(0, 4)}.${date.slice(5, 7)}`;

/**
 * The firmware: what the unit runs right now as release notes, then the
 * dated change log, by year.
 */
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
          { label: "Firmware", value: version(now.updatedAt) },
          { label: "Flashed", value: formatDate(now.updatedAt) },
          { label: "Notes", value: pad2(now.items.length) },
          { label: "Log entries", value: pad2(changelog.length) },
        ]}
      />

      <Container
        as="section"
        aria-labelledby="notes-heading"
        className="mt-section grid gap-x-10 gap-y-8 lg:grid-cols-12"
      >
        <div className="lg:col-span-4">
          <h2
            id="notes-heading"
            className="border-b border-line-strong pb-3 label"
          >
            Release notes, {version(now.updatedAt)}
          </h2>
          <div className="glass mt-6 grid gap-1 rounded-[10px] px-4 py-4">
            <p className="flex items-center gap-2 font-mono text-label tracking-[0.06em] text-dot/70 uppercase">
              <span aria-hidden className="led" data-on="" />
              Running
            </p>
            <p className="figure text-h2 leading-none text-dot">
              {version(now.updatedAt)}
            </p>
          </div>
        </div>
        <ol className="lg:col-span-8">
          {now.items.map((item, i) => (
            <li
              key={item.text}
              className="grid grid-cols-[3rem_minmax(0,1fr)] items-baseline gap-3 border-b border-line py-5 first:pt-0"
            >
              <span aria-hidden className="figure text-label-lg text-faint">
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
          kicker="Change log, by year"
          title="Log"
          action={
            <nav aria-label="Years" className="flex flex-wrap gap-x-4">
              {years.map((year) => (
                <a
                  key={year.year}
                  href={`#log-${year.year}`}
                  className={`inline-flex min-h-11 items-center figure ${linkClass}`}
                >
                  {year.year}
                </a>
              ))}
            </nav>
          }
        />
        <div data-scene-section>
          {years.map((year) => (
            <section
              key={year.year}
              aria-labelledby={`log-${year.year}`}
              className="grid gap-x-6 border-b border-line-strong md:grid-cols-[8rem_minmax(0,1fr)]"
            >
              <h3
                id={`log-${year.year}`}
                className="scroll-mt-8 pt-4 figure text-h3"
              >
                {year.year}
              </h3>
              <ol>
                {year.entries.map((entry) => (
                  <li
                    key={entry.id}
                    className="grid gap-x-5 gap-y-1 border-b border-line py-4 last:border-b-0 sm:grid-cols-[6rem_minmax(0,1fr)_7rem] sm:items-baseline"
                  >
                    <time dateTime={entry.date} className="label text-ink!">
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
                    <span className="label sm:text-right">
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
