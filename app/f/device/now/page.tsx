import type { Metadata } from "next";
import {
  FlashReader,
  type FlashEntry,
} from "@/flavors/device/components/firmware/flash-reader";
import {
  readerUnitData,
  ReaderUnitDrawing,
} from "@/flavors/device/components/firmware/reader-unit";
import { Page } from "@/flavors/device/components/site/page";
import { SectionSpy } from "@/flavors/device/components/site/section-spy";
import { linkClass } from "@/flavors/device/components/ui/link-class";
import { pad2 } from "@/flavors/device/lib/product";
import { flashAddress, flashLine } from "@/flavors/device/lib/segments";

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
  const flash: FlashEntry[] = years.flatMap((year, bank) =>
    year.entries.map((entry, i) => ({
      id: entry.id,
      address: flashAddress(bank, i),
      year: year.year,
      line: flashLine(entry),
      date: formatShortDate(entry.date),
      category: updateCategoryLabels[entry.category],
      text: entry.text,
    }))
  );

  return (
    <Page>
      <div className="mx-auto max-w-[96rem] px-gutter pt-6 lg:pt-8">
        <section
          aria-labelledby="page-title"
          className="glass relative overflow-hidden rounded-[18px] p-5 sm:p-8 lg:p-10"
        >
          <div
            aria-hidden
            className="pointer-events-none absolute inset-0 bg-[radial-gradient(var(--color-dot-dim)_1px,transparent_1.2px)] [background-size:6px_6px]"
          />
          <div className="relative grid gap-x-10 gap-y-8 lg:grid-cols-12">
            <header className="lg:col-span-5">
              <p className="flex items-center gap-2.5 font-mono text-label tracking-[0.08em] text-dot/70 uppercase">
                <span aria-hidden className="led" data-on="" />
                05 Firmware, running
              </p>
              <h1
                id="page-title"
                className="mt-5 figure text-[clamp(3rem,1.5rem+6vw,6.5rem)] leading-[0.85] tracking-[-0.05em] text-dot"
              >
                <span className="sr-only">{page.title}: firmware </span>
                {version(now.updatedAt)}
              </h1>
              <p className="mt-5 max-w-[36ch] text-dot/75">
                {page.description}
              </p>
              <div className="mt-8 grid gap-2">
                <p className="flex justify-between font-mono text-label tracking-[0.06em] text-dot/70 uppercase">
                  <span>
                    Flashed{" "}
                    <time dateTime={now.updatedAt}>
                      {formatDate(now.updatedAt)}
                    </time>
                  </span>
                  <span>Verified</span>
                </p>
                <span
                  aria-hidden
                  className="grid h-3 grid-cols-[repeat(24,minmax(0,1fr))] gap-[3px]"
                >
                  {Array.from({ length: 24 }, (_, i) => (
                    <span key={i} className="rounded-[1px] bg-signal" />
                  ))}
                </span>
              </div>
            </header>
            <section aria-labelledby="notes-heading" className="lg:col-span-7">
              <h2
                id="notes-heading"
                className="border-b border-dot/20 pb-2 font-mono text-label tracking-[0.08em] text-dot/70 uppercase"
              >
                Release notes, {pad2(now.items.length)} changes
              </h2>
              <ol>
                {now.items.map((item, i) => (
                  <li
                    key={item.text}
                    className="grid grid-cols-[3.5rem_minmax(0,1fr)] items-baseline gap-3 border-b border-dot/10 py-4"
                  >
                    <span
                      aria-hidden
                      className="font-mono text-label-lg text-signal"
                    >
                      {">"} {pad2(i + 1)}
                    </span>
                    <p className="text-lead text-dot">
                      {item.link ? (
                        <a
                          {...hrefProps(item.link)}
                          className="underline decoration-dot/40 underline-offset-[0.2em] fine:hover:decoration-signal"
                        >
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
          </div>
        </section>

        <section
          id="log"
          aria-labelledby="log-heading"
          className="mt-section scroll-mt-8"
        >
          <div className="flex flex-wrap items-end justify-between gap-4 border-b border-line-strong pb-3">
            <h2 id="log-heading" className="grid gap-2">
              <span className="label">Flash memory</span>
              <span className="text-h2">Change log</span>
            </h2>
            <nav
              aria-label="Banks by year"
              className="flex flex-wrap gap-1.5 print:hidden"
            >
              {years.map((year) => (
                <a
                  key={year.year}
                  href={`#log-${year.year}`}
                  data-spy={`bank-${year.year}`}
                  className="bank-key hw-key inline-flex h-11 min-w-14 items-center justify-center px-2 figure text-label-lg"
                >
                  {year.year}
                </a>
              ))}
            </nav>
          </div>
          {flash.length > 0 ? (
            <FlashReader
              entries={flash}
              unit={{
                data: readerUnitData(flash),
                drawing: <ReaderUnitDrawing />,
              }}
            />
          ) : null}
          <div data-scene-section>
            {years.map((year, bank) => (
              <section
                key={year.year}
                id={`bank-${year.year}`}
                aria-labelledby={`log-${year.year}`}
                className="grid gap-x-8 border-b border-line-strong md:grid-cols-[10rem_minmax(0,1fr)] print:block"
              >
                <div className="md:sticky md:top-4 md:self-start">
                  <h3
                    id={`log-${year.year}`}
                    className="scroll-mt-8 pt-5 figure text-h2 leading-none"
                  >
                    {year.year}
                  </h3>
                  <p className="mt-2 pb-3 label">
                    Bank {pad2(bank)}, {pad2(year.entries.length)} entries
                  </p>
                </div>
                <ol>
                  {year.entries.map((entry, i) => (
                    <li
                      key={entry.id}
                      id={`entry-${entry.id}`}
                      className="grid scroll-mt-24 grid-cols-[3.25rem_minmax(0,1fr)] gap-x-4 gap-y-1 border-b border-line py-4 last:border-b-0 sm:grid-cols-[3.25rem_5.5rem_minmax(0,1fr)_7rem] sm:items-baseline"
                    >
                      <span
                        aria-hidden
                        className="font-mono text-label text-faint"
                      >
                        {flashAddress(bank, i)}
                      </span>
                      <time dateTime={entry.date} className="label text-ink!">
                        {formatShortDate(entry.date)}
                      </time>
                      <p className="col-start-2 leading-snug sm:col-start-3">
                        {entry.link ? (
                          <a {...hrefProps(entry.link)} className={linkClass}>
                            {entry.text}
                          </a>
                        ) : (
                          entry.text
                        )}
                      </p>
                      <span className="col-start-2 label sm:col-start-4 sm:text-right">
                        {updateCategoryLabels[entry.category]}
                      </span>
                    </li>
                  ))}
                </ol>
              </section>
            ))}
          </div>
          <SectionSpy ids={years.map((year) => `bank-${year.year}`)} />
        </section>
      </div>
    </Page>
  );
}
