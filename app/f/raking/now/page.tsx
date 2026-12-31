import type { Metadata } from "next";
import { IncenseClock } from "@/flavors/raking/components/now/incense-clock";
import { Page } from "@/flavors/raking/components/site/page";
import { linkClass } from "@/flavors/raking/components/ui/link-class";
import { capital, pad2, spell } from "@/flavors/raking/lib/collection";
import { hashString } from "@/flavors/raking/lib/garden/hash";
import { cssVars } from "@/flavors/raking/lib/utils";

import { sitePage } from "@/content/site";
import { getChangelog, getNow } from "@/lib/data";
import { groupByYear } from "@/lib/data/group-by-year";
import { updateCategoryLabels } from "@/lib/data/labels";
import {
  formatDate,
  formatMonthYear,
  formatShortDate,
  isMonthPrecision,
} from "@/lib/format";
import { pageMetadata } from "@/lib/metadata";
import { hrefProps } from "@/lib/safe-href";

const page = sitePage("/now");

export function generateMetadata(): Promise<Metadata> {
  return pageMetadata(page);
}

/** Each plaque hangs a little askew, the same way every visit. */
const tilt = (text: string) => ((Math.abs(hashString(text)) % 7) - 3) * 0.6;

/**
 * In the studio: what is in hand now, hung as wooden plaques (ema) on a
 * rail, each with its own small tilt; then the garden diary, every dated
 * entry by year.
 */
export default async function NowPage() {
  const [now, changelog] = await Promise.all([getNow(), getChangelog()]);
  const years = groupByYear(changelog);
  // The incense trail runs the diary oldest first, up to the page's date.
  const diary = [...changelog]
    .sort((a, b) => a.date.localeCompare(b.date))
    .map((entry) => ({
      id: entry.id,
      date: entry.date,
      when: isMonthPrecision(entry.date)
        ? formatMonthYear(entry.date)
        : formatDate(entry.date),
      kind: updateCategoryLabels[entry.category],
      text: entry.text,
      link: entry.link,
    }));

  return (
    <Page>
      <header className="rl-room-head">
        <div className="min-w-0">
          <p className="label">In the studio · {formatDate(now.updatedAt)}</p>
          <h1 className="mt-6 text-title">{page.title}</h1>
        </div>
        <p className="max-w-[38ch] text-lead text-soft">{page.description}</p>
      </header>

      <section aria-labelledby="hand-heading" className="mt-14 px-gutter">
        <h2 id="hand-heading" className="label">
          In hand · {capital(spell(now.items.length))}
        </h2>
        <div aria-hidden className="rl-ema-rail" />
        <ol className="rl-ema-row">
          {now.items.map((item, i) => (
            <li
              key={item.text}
              className="rl-ema"
              style={cssVars({ "--tilt": `${tilt(item.text)}deg` })}
            >
              <span aria-hidden className="rl-ema-cord" />
              <div className="rl-ema-board">
                <span aria-hidden className="rl-ema-number figures">
                  {pad2(i + 1)}
                </span>
                <p className="rl-ema-text">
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
          ))}
        </ol>
      </section>

      {diary.length > 0 ? (
        <section
          aria-labelledby="incense-heading"
          className="rl-incense-room"
          data-print="hide"
        >
          <div>
            <h2 id="incense-heading" className="label">
              The incense clock
            </h2>
            <p className="mt-3 max-w-[44ch] text-soft">
              The diary laid as one trail of incense in a box of pressed ash,
              from the first entry to this page&apos;s date, a tag at every
              date. Carry the ember along it to read what it burnt past.
            </p>
          </div>
          <IncenseClock
            entries={diary}
            to={now.updatedAt.slice(0, 10)}
            toLabel={formatDate(now.updatedAt)}
            inHand={
              now.items.length === 1
                ? "one thing"
                : `${spell(now.items.length)} things`
            }
          />
        </section>
      ) : null}

      <section
        id="log"
        aria-labelledby="log-heading"
        className="mt-section scroll-mt-8 px-gutter"
      >
        <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-4 border-b border-line-strong pb-4">
          <div>
            <p className="label">The garden diary</p>
            <h2 id="log-heading" className="mt-3 text-h2">
              Log
            </h2>
          </div>
          <nav
            aria-label="Years"
            className="flex flex-wrap gap-x-5 print:hidden"
          >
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
        </div>
        <div className="rl-diary">
          {years.map((year) => (
            <section
              key={year.year}
              aria-labelledby={`log-${year.year}`}
              className="rl-diary-year"
            >
              <h3
                id={`log-${year.year}`}
                className="rl-diary-numeral scroll-mt-8 figures"
              >
                {year.year}
              </h3>
              <ol className="rl-diary-entries">
                {year.entries.map((entry) => (
                  <li key={entry.id} className="rl-diary-entry">
                    <time dateTime={entry.date} className="label figures">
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
                    <span className="text-sm text-faint">
                      {updateCategoryLabels[entry.category]}
                    </span>
                  </li>
                ))}
              </ol>
            </section>
          ))}
        </div>
      </section>
    </Page>
  );
}
