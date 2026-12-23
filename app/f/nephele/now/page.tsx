import type { Metadata } from "next";
import { SunPrint } from "@/flavors/nephele/components/cyanotype/sun-print";
import { NoteSymbol } from "@/flavors/nephele/components/notes/symbol";
import { Page } from "@/flavors/nephele/components/site/page";
import { linkClass } from "@/flavors/nephele/components/ui/link-class";
import { collection, pad2 } from "@/flavors/nephele/lib/collection";

import { sitePage } from "@/content/site";
import { getChangelog, getNow, getProjects } from "@/lib/data";
import { groupByYear } from "@/lib/data/group-by-year";
import { updateCategoryLabels } from "@/lib/data/labels";
import type { UpdateCategory } from "@/lib/data/types";
import { formatDate, formatShortDate } from "@/lib/format";
import { pageMetadata } from "@/lib/metadata";
import { hrefProps } from "@/lib/safe-href";

const page = sitePage("/now");

export function generateMetadata(): Promise<Metadata> {
  return pageMetadata(page);
}

const KINDS: readonly UpdateCategory[] = [
  "project",
  "work",
  "site",
  "learning",
  "life",
];

/**
 * Field notes: a sun print of the plate in hand, to expose by holding it
 * to the sky; the present weather (what is in hand now) as the day's
 * report, then the diary, every dated entry by year, each marked with
 * its sign. The key above the diary is a set of toggles that keep one
 * kind of entry or several.
 */
export default async function NowPage() {
  const [now, changelog, projects] = await Promise.all([
    getNow(),
    getChangelog(),
    getProjects(),
  ]);
  // The plate in hand: the first still forming, else the first featured.
  const clouds = collection(projects).clouds;
  const inHand =
    clouds.find((cl) => cl.status === "wip") ??
    clouds.find((cl) => cl.featured) ??
    clouds[0];
  const years = groupByYear(changelog);
  const used = KINDS.filter((kind) =>
    changelog.some((entry) => entry.category === kind)
  );

  return (
    <Page>
      <div className="nf-notes">
        <header className="nf-notes-head">
          <div>
            <p className="label">Field notes</p>
            <h1 className="mt-5 text-title">{page.title}</h1>
            <p className="mt-5 max-w-[36ch] text-lead text-soft">
              {page.description}
            </p>
          </div>
          {inHand ? (
            <SunPrint
              cloud={inHand}
              date={now.updatedAt}
              dateLabel={formatDate(now.updatedAt)}
              id="now-print"
            />
          ) : null}
        </header>

        <section aria-labelledby="present-heading" className="nf-present">
          <div className="nf-present-stamp">
            <h2 id="present-heading" className="label">
              Present weather
            </h2>
            <p className="mt-3 text-h3">
              <time dateTime={now.updatedAt}>{formatDate(now.updatedAt)}</time>
            </p>
            <p className="mt-1 text-sm text-soft">Last entered</p>
          </div>
          <ol className="nf-present-items">
            {now.items.map((item, i) => (
              <li key={item.text}>
                <span aria-hidden className="nf-present-no figures">
                  {pad2(i + 1)}
                </span>
                <p>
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

        <section
          id="log"
          aria-labelledby="log-heading"
          className="nf-diary scroll-mt-8"
          data-notes
        >
          <div className="nf-diary-head">
            <div>
              <h2 id="log-heading" className="text-h2">
                The diary
              </h2>
              <p className="mt-2 text-sm text-soft" data-notes-count>
                All {changelog.length} entries
              </p>
            </div>
            <div
              role="group"
              aria-label="Keep entries of a kind"
              className="nf-diary-key"
            >
              {used.map((kind) => (
                <button
                  key={kind}
                  type="button"
                  aria-pressed="false"
                  data-kind={kind}
                  className="nf-key-toggle"
                >
                  <NoteSymbol category={kind} />
                  {updateCategoryLabels[kind]}
                </button>
              ))}
            </div>
          </div>
          <nav aria-label="Years" className="nf-diary-years">
            {years.map((year) => (
              <a key={year.year} href={`#log-${year.year}`} className="figures">
                {year.year}
              </a>
            ))}
          </nav>
          {years.map((year) => (
            <section
              key={year.year}
              aria-labelledby={`log-${year.year}`}
              data-year={year.year}
              className="nf-diary-year"
            >
              <h3
                id={`log-${year.year}`}
                className="nf-diary-year-title figures"
              >
                {year.year}
              </h3>
              <ol>
                {year.entries.map((entry) => (
                  <li key={entry.id} data-category={entry.category}>
                    <time dateTime={entry.date} className="figures">
                      {formatShortDate(entry.date)}
                    </time>
                    <span className="nf-diary-sign">
                      <NoteSymbol category={entry.category} />
                      <span className="sr-only">
                        {updateCategoryLabels[entry.category]}:
                      </span>
                    </span>
                    <p>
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
