import type { Metadata } from "next";
import { CardIndex } from "@/flavors/enfilade/components/now/card-index";
import { linkClass } from "@/flavors/enfilade/components/primitives/link-class";
import { Page } from "@/flavors/enfilade/components/site/page";
import { capital, spell } from "@/flavors/enfilade/lib/gallery";
import { cn } from "@/flavors/enfilade/lib/utils";

import { sitePage } from "@/content/site";
import { getChangelog, getNow } from "@/lib/data";
import { groupByYear } from "@/lib/data/group-by-year";
import { updateCategoryLabels } from "@/lib/data/labels";
import {
  formatDate,
  formatMonthYear,
  formatShortDate,
  toDateTime,
} from "@/lib/format";
import { pageMetadata } from "@/lib/metadata";
import { hrefProps } from "@/lib/safe-href";

const page = sitePage("/now");

export function generateMetadata(): Promise<Metadata> {
  return pageMetadata(page);
}

/**
 * Off the plan, in the atrium: what is on now hangs as banners from one
 * rod, each a single item, swinging a little as it comes into view and
 * when pointed at. Under them the registrar's card index, a card to each
 * change to the show, to riffle by hand; then the exhibition register
 * itself, ruled by year as a registrar keeps it.
 */
export default async function NowPage() {
  const [now, changelog] = await Promise.all([getNow(), getChangelog()]);
  const years = groupByYear(changelog);
  const kinds = Object.keys(updateCategoryLabels);
  const cards = changelog.map((entry) => ({
    id: entry.id,
    year: Number(entry.date.slice(0, 4)),
    month: formatMonthYear(entry.date),
    date: formatDate(entry.date),
    dateTime: toDateTime(entry.date),
    kind: updateCategoryLabels[entry.category],
    place: Math.max(0, kinds.indexOf(entry.category)),
    text: entry.text,
    ...hrefProps(entry.link),
  }));

  return (
    <Page>
      <section
        aria-labelledby="now-heading"
        className="mx-auto w-full max-w-[100rem] px-gutter pt-[clamp(2.5rem,1.5rem+4vw,6rem)]"
      >
        <div className="grid gap-6 lg:grid-cols-12 lg:items-end">
          <div className="lg:col-span-7">
            <p className="smallcaps">
              The atrium <span aria-hidden>·</span> currently on view
            </p>
            <h1 id="now-heading" className="mt-6 -ml-[0.04em] text-display">
              {page.title}
            </h1>
          </div>
          <div className="lg:col-span-5">
            <p className="max-w-[38ch] text-lead text-soft">
              {page.description}
            </p>
            <p className="mt-4 smallcaps">
              Rehung{" "}
              <time dateTime={now.updatedAt} className="text-ink">
                {formatDate(now.updatedAt)}
              </time>
            </p>
          </div>
        </div>

        {/* The rod the banners hang from. */}
        <div aria-hidden className="banner-rod mt-14 print:mt-4" />
        <ol
          aria-label={`${capital(spell(now.items.length))} on view`}
          className={cn(
            "grid grid-cols-1 gap-x-5 gap-y-8 sm:grid-cols-2 print:break-inside-avoid print:grid-cols-3",
            now.items.length >= 4 ? "lg:grid-cols-4" : "lg:grid-cols-3"
          )}
        >
          {now.items.map((item, i) => (
            <li key={item.text} className="banner">
              <div className="banner-cloth grid min-h-[22rem] content-between gap-8 p-6 pt-9 print:min-h-0 print:gap-3 print:p-4 print:pt-5">
                <span
                  aria-hidden
                  className="numeral-italic text-[clamp(4rem,3rem+3vw,6rem)] leading-[0.8] text-patina"
                >
                  {i + 1}
                </span>
                <p className="font-display text-[clamp(1.375rem,1.1rem+0.6vw,1.75rem)] leading-[1.2]">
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

      <CardIndex cards={cards} kinds={Object.values(updateCategoryLabels)} />

      <section
        id="log"
        aria-labelledby="log-heading"
        className="mx-auto mt-section w-full max-w-[100rem] scroll-mt-8 px-gutter"
      >
        <div className="grid gap-4 border-b-[3px] border-double border-line-strong pb-5 md:grid-cols-[minmax(0,1fr)_auto] md:items-end">
          <div>
            <p className="smallcaps">Kept by the registrar</p>
            <h2 id="log-heading" className="mt-3 text-h2">
              The exhibition register
            </h2>
          </div>
          <nav
            aria-label="Years in the register"
            className="flex flex-wrap gap-x-4"
          >
            {years.map((year) => (
              <a
                key={year.year}
                href={`#log-${year.year}`}
                className={`inline-flex min-h-11 items-center numeral-italic text-[1.25rem] ${linkClass}`}
              >
                {year.year}
              </a>
            ))}
          </nav>
        </div>
        {years.length === 0 ? (
          <p className="py-8 text-soft">Nothing is in the register yet.</p>
        ) : null}
        {years.map((year) => (
          <section
            key={year.year}
            aria-labelledby={`log-${year.year}`}
            className="grid gap-x-8 border-b border-line-strong md:grid-cols-[10rem_minmax(0,1fr)] print:grid-cols-[5rem_minmax(0,1fr)]"
          >
            <h3
              id={`log-${year.year}`}
              className="scroll-mt-8 pt-5 numeral-italic text-[clamp(2.5rem,2rem+2vw,4rem)] leading-none text-faint md:sticky md:top-6 md:self-start md:pb-5 print:text-[2rem]"
            >
              {year.year}
            </h3>
            <table className="w-full border-collapse text-left">
              <caption className="sr-only">
                Register entries for {year.year}
              </caption>
              <thead className="sr-only">
                <tr>
                  <th scope="col">Date</th>
                  <th scope="col">Entry</th>
                  <th scope="col">Kind</th>
                </tr>
              </thead>
              <tbody>
                {year.entries.map((entry) => (
                  <tr
                    key={entry.id}
                    className="border-b border-line last:border-b-0 max-sm:grid max-sm:py-3"
                  >
                    <td className="py-4 pr-5 align-baseline whitespace-nowrap max-sm:py-0 sm:w-28 print:w-20">
                      <time
                        dateTime={entry.date}
                        className="smallcaps text-ink!"
                      >
                        {formatShortDate(entry.date)}
                      </time>
                    </td>
                    <td className="py-4 pr-5 align-baseline leading-snug max-sm:py-1 print:w-full">
                      {entry.link ? (
                        <a {...hrefProps(entry.link)} className={linkClass}>
                          {entry.text}
                        </a>
                      ) : (
                        entry.text
                      )}
                    </td>
                    <td className="py-4 align-baseline max-sm:py-0 sm:w-32 sm:text-right print:whitespace-nowrap">
                      <span className="smallcaps">
                        {updateCategoryLabels[entry.category]}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        ))}
      </section>
    </Page>
  );
}
