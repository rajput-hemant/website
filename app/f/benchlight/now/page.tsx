import type { Metadata } from "next";
import { SectionSign } from "@/flavors/benchlight/components/bench/section-sign";
import { DaybookIndex } from "@/flavors/benchlight/components/now/daybook-index";
import { ShopHead } from "@/flavors/benchlight/components/shop/shop-head";
import { Page } from "@/flavors/benchlight/components/site/page";
import { pad2 } from "@/flavors/benchlight/lib/collection";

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
 * The shop's board by the door: the "now" sign lit over a felt letter
 * board of what is in hand, then the day book, every dated entry ruled
 * in by year, with a thumb index cut into its edge to keep one kind.
 */
export default async function NowPage() {
  const [now, changelog] = await Promise.all([getNow(), getChangelog()]);
  const years = groupByYear(changelog);
  const kinds = Object.entries(updateCategoryLabels)
    .map(([key, label]) => ({
      key,
      label,
      count: changelog.filter((entry) => entry.category === key).length,
    }))
    .filter((kind) => kind.count > 0);

  return (
    <Page>
      <ShopHead
        line={["In the works", `Updated ${formatDate(now.updatedAt)}`]}
        title={page.title}
        lede={page.description}
      />

      <section
        aria-labelledby="board-heading"
        className="mx-auto mt-[clamp(2.5rem,2rem+2vw,4rem)] grid w-full max-w-[96rem] items-start gap-x-12 gap-y-8 px-gutter lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]"
      >
        <div className="bn-open">
          <SectionSign section="now" />
          <p className="bn-open-note">
            Lit while the work below is on the bench.
          </p>
        </div>
        <div className="bn-letterboard">
          <h2 id="board-heading" className="bn-letterboard-head">
            In hand
          </h2>
          <ol className="bn-letterboard-rows">
            {now.items.map((item, i) => (
              <li key={item.text}>
                <span aria-hidden className="bn-letterboard-no">
                  {pad2(i + 1)}
                </span>
                <p>
                  {item.link ? (
                    <a
                      {...hrefProps(item.link)}
                      className="bn-letterboard-link"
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
        </div>
      </section>

      <section
        id="log"
        aria-labelledby="log-heading"
        className="mx-auto mt-section w-full max-w-[96rem] scroll-mt-8 px-gutter"
      >
        <div className="bn-daybook">
          <div className="bn-daybook-head">
            <h2 id="log-heading" className="bn-daybook-title">
              The day book
            </h2>
            <nav aria-label="Years" className="flex flex-wrap gap-x-2">
              {years.map((year) => (
                <a
                  key={year.year}
                  href={`#log-${year.year}`}
                  className="bn-ticket-link min-w-11 justify-center figures"
                >
                  {year.year}
                </a>
              ))}
            </nav>
          </div>
          {kinds.length > 1 ? (
            <DaybookIndex kinds={kinds} total={changelog.length} />
          ) : null}
          {years.map((year) => (
            <section
              key={year.year}
              aria-labelledby={`log-${year.year}`}
              className="bn-daybook-year"
            >
              <h3 id={`log-${year.year}`} className="bn-daybook-yearno">
                {year.year}
              </h3>
              <ol>
                {year.entries.map((entry) => (
                  <li
                    key={entry.id}
                    data-kind={entry.category}
                    className="bn-daybook-row"
                  >
                    <time dateTime={entry.date} className="bn-daybook-date">
                      {formatShortDate(entry.date)}
                    </time>
                    <p>
                      {entry.link ? (
                        <a
                          {...hrefProps(entry.link)}
                          className="bn-ticket-link min-h-0"
                        >
                          {entry.text}
                        </a>
                      ) : (
                        entry.text
                      )}
                    </p>
                    <span className="bn-daybook-kind">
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
