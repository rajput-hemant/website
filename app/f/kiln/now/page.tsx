import type { Metadata } from "next";
import { SpyHole } from "@/flavors/kiln/components/now/spy-hole";
import { Page } from "@/flavors/kiln/components/site/page";
import { linkClass } from "@/flavors/kiln/components/ui/link-class";
import { pad2 } from "@/flavors/kiln/lib/catalogue";
import { spyHole } from "@/flavors/kiln/lib/spy-hole";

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
 * On the wheel: what is being made now, set out on a ware board to dry,
 * one bat each; the kiln's spy hole, where the diary's years stand as
 * cones that bend as the heat walks the diary; then the studio diary, a
 * ruled notebook dated by year.
 */
export default async function NowPage() {
  const [now, changelog] = await Promise.all([getNow(), getChangelog()]);
  const years = groupByYear(changelog);
  const spy = spyHole(changelog, now.updatedAt);

  return (
    <Page>
      <div className="mx-auto w-full max-w-[84rem] px-gutter pt-[clamp(1.5rem,0.8rem+2vw,3rem)]">
        <p className="label">
          Kiln Book <span aria-hidden>·</span> now, set out to dry
        </p>
        <h1 className="mt-3 -ml-[0.04em] text-title">
          On the ware <em>board</em>
        </h1>
        <p className="mt-4 max-w-[48ch] text-soft">
          {page.description} Updated{" "}
          <time dateTime={now.updatedAt} className="text-ink">
            {formatDate(now.updatedAt)}
          </time>
          .
        </p>

        <section aria-labelledby="board-heading" className="mt-10">
          <h2 id="board-heading" className="sr-only">
            What is on the wheel now
          </h2>
          <ol className="ware-board grid gap-3 sm:grid-cols-2 xl:grid-cols-3 print:grid-cols-1 print:gap-1">
            {now.items.map((item, i) => (
              <li
                key={item.text}
                className="grid grid-cols-[3rem_minmax(0,1fr)] items-start gap-4 rounded-sm bg-raise/85 p-4 shadow-[0_1px_0_var(--color-line-strong)] print:p-1"
              >
                <span aria-hidden className="bat folio text-[1.25rem]">
                  {pad2(i + 1)}
                </span>
                <p className="pt-1 text-lead">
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
        </section>
      </div>

      {spy ? (
        <section
          aria-labelledby="spy-heading"
          data-print="hide"
          className="mx-auto mt-section w-full max-w-[84rem] px-gutter"
        >
          <h2 id="spy-heading" className="text-h2">
            Through the spy hole
          </h2>
          <p className="mt-2 mb-8 max-w-[52ch] text-soft">
            The diary as one long firing: a cone in the pack for every year it
            has entries. Raise the heat and each year&apos;s cone leans as its
            entries are written, and goes down once its year is out.
          </p>
          <SpyHole spy={spy} />
        </section>
      ) : null}

      <section
        id="log"
        aria-labelledby="diary-heading"
        className="mx-auto mt-section grid w-full max-w-[84rem] scroll-mt-8 gap-x-12 gap-y-6 px-gutter lg:grid-cols-[14rem_minmax(0,1fr)] print:mt-6 print:gap-y-3"
      >
        <div className="lg:sticky lg:top-6 lg:self-start">
          <h2 id="diary-heading" className="text-h2">
            The studio <em>diary</em>
          </h2>
          <p className="mt-2 text-sm text-soft">
            The changelog, dated, a page a year.
          </p>
          <nav
            aria-label="Years in the diary"
            data-print="hide"
            className="mt-4"
          >
            <ul className="flex flex-wrap gap-2 lg:grid">
              {years.map((year) => (
                <li key={year.year}>
                  <a
                    href={`#log-${year.year}`}
                    className="inline-flex min-h-11 items-center gap-2 rounded-sm px-3 font-display text-[1.375rem] shadow-[inset_0_0_0_1px_var(--color-line-strong)] fine:hover:text-accent"
                  >
                    {year.year}
                    <span className="label figures">{year.entries.length}</span>
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        </div>
        <div className="grid gap-8 print:gap-2">
          {years.map((year) => (
            <section
              key={year.year}
              aria-labelledby={`log-${year.year}`}
              className="notebook break-inside-avoid px-4 pt-3 pb-6 sm:px-8 print:bg-none print:pt-1 print:pb-1"
            >
              <h3
                id={`log-${year.year}`}
                className="scroll-mt-8 break-after-avoid folio text-[2.25rem] leading-[2rem] print:text-[1.5rem] print:leading-7"
              >
                {year.year}
              </h3>
              <ol className="mt-4 print:mt-0">
                {year.entries.map((entry) => (
                  <li
                    key={entry.id}
                    className="grid gap-x-5 py-1 leading-[2rem] sm:grid-cols-[6.5rem_minmax(0,1fr)_auto] print:py-0 print:leading-6"
                  >
                    <time
                      dateTime={entry.date}
                      className="hand text-[1.125rem] text-soft"
                    >
                      {formatShortDate(entry.date)}
                    </time>
                    <p className="leading-[2rem] print:leading-6">
                      {entry.link ? (
                        <a {...hrefProps(entry.link)} className={linkClass}>
                          {entry.text}
                        </a>
                      ) : (
                        entry.text
                      )}
                    </p>
                    <span className="label leading-[2rem] sm:text-right print:leading-6">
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
