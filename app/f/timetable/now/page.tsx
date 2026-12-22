import type { Metadata } from "next";
import {
  Canopy,
  Fascia,
  PlatformSection,
} from "@/flavors/timetable/components/site/furniture";
import { Page } from "@/flavors/timetable/components/site/page";
import { SceneView } from "@/flavors/timetable/components/site/scene-view";
import { DrumPoster } from "@/flavors/timetable/components/site/view-posters";
import { Container, Tag } from "@/flavors/timetable/components/ui";
import { RowFilter } from "@/flavors/timetable/components/ui/row-filter";

import { sitePage } from "@/content/site";
import { getChangelog, getNow } from "@/lib/data";
import { groupByYear } from "@/lib/data/group-by-year";
import { updateCategoryLabels } from "@/lib/data/labels";
import type { UpdateCategory } from "@/lib/data/types";
import { formatDate, formatShortDate } from "@/lib/format";
import { pageMetadata } from "@/lib/metadata";
import { pad2 } from "@/lib/pad2";
import { hrefProps } from "@/lib/safe-href";

const page = sitePage("/now");

export function generateMetadata(): Promise<Metadata> {
  return pageMetadata(page);
}

/** Current position, then every service update, newest first, by year. */
export default async function NowPage() {
  const [now, changelog] = await Promise.all([getNow(), getChangelog()]);
  const years = groupByYear(changelog);
  const counts = new Map<UpdateCategory, number>();
  for (const entry of changelog) {
    counts.set(entry.category, (counts.get(entry.category) ?? 0) + 1);
  }
  const options = [...counts].map(([slug, count]) => ({
    slug,
    label: updateCategoryLabels[slug],
    count,
  }));

  return (
    <Page>
      <Canopy
        platform="5"
        kicker="Current position"
        title={page.title}
        lede={page.description}
        meta={[
          { label: "Last updated", value: formatDate(now.updatedAt) },
          { label: "Service updates", value: String(changelog.length) },
        ]}
        scene="now"
      />

      <PlatformSection
        id="position"
        kicker="You are here"
        title="Current position"
      >
        <ol className="grid gap-3 md:grid-cols-2">
          {now.items.map((item, i) => (
            <li
              key={item.text}
              data-scene-item={`now:${i}`}
              data-scene-label={`Notice ${i + 1}|${now.items.length} in force`}
              className="grid grid-cols-[2.5rem_minmax(0,1fr)] items-baseline gap-4 rounded-md bg-surface px-5 py-5 shadow-[inset_4px_0_0_var(--color-signal)]"
            >
              <span className="font-mono text-mono-sm font-bold text-ink-soft">
                {pad2(i + 1)}
              </span>
              <p className="text-lead leading-snug">
                {item.link ? (
                  <a
                    {...hrefProps(item.link)}
                    className="underline decoration-rule-strong decoration-2 underline-offset-[0.22em] fine:hover:decoration-ink"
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
      </PlatformSection>

      <Container
        as="section"
        id="log"
        aria-labelledby="log-heading"
        className="mt-section"
      >
        <Fascia
          id="log-heading"
          kicker="Service updates"
          title="What changed"
          aside={
            <div className="flex items-center gap-4">
              <SceneView
                id="drum"
                poster={<DrumPoster />}
                className="h-11 w-24 cursor-pointer"
              />
              <nav aria-label="Years" className="flex flex-wrap gap-x-4">
                {years.map((year) => (
                  <a
                    key={year.year}
                    href={`#log-${year.year}`}
                    className="inline-flex min-h-11 items-center font-bold text-ink underline decoration-rule-strong decoration-2 underline-offset-[0.25em]"
                  >
                    {year.year}
                  </a>
                ))}
              </nav>
            </div>
          }
        />
        <RowFilter
          boardId="updates"
          filterKey="category"
          label="Filter updates by category"
          allLabel="All updates"
          options={options}
          className="mt-6"
        />
        <div id="updates" data-scene-section className="mt-6">
          {years.map((year) => (
            <section
              key={year.year}
              data-filter-group
              aria-labelledby={`log-${year.year}`}
              className="grid gap-x-6 border-t-[3px] border-rule-strong md:grid-cols-[8rem_minmax(0,1fr)]"
            >
              <h3
                id={`log-${year.year}`}
                className="pt-4 font-mono text-h3 font-bold tracking-normal"
              >
                {year.year}
              </h3>
              <ol>
                {year.entries.map((entry) => (
                  <li
                    key={entry.id}
                    data-category={entry.category}
                    className="grid gap-x-5 gap-y-2 border-b border-rule py-4 last:border-b-0 sm:grid-cols-[6rem_minmax(0,1fr)_auto] sm:items-baseline"
                  >
                    <time
                      dateTime={entry.date}
                      className="font-mono text-mono font-bold"
                    >
                      {formatShortDate(entry.date)}
                    </time>
                    <p className="leading-snug">
                      {entry.link ? (
                        <a
                          {...hrefProps(entry.link)}
                          className="underline decoration-rule-strong decoration-2 underline-offset-[0.22em] fine:hover:decoration-ink"
                        >
                          {entry.text}
                        </a>
                      ) : (
                        entry.text
                      )}
                    </p>
                    <Tag className="justify-self-start text-xs">
                      {updateCategoryLabels[entry.category]}
                    </Tag>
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
