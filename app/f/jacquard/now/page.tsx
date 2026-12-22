import type { Metadata } from "next";
import { NowItem } from "@/flavors/jacquard/components/now/now-item";
import { CardHead } from "@/flavors/jacquard/components/site/card-head";
import { Page } from "@/flavors/jacquard/components/site/page";
import { SceneSlot } from "@/flavors/jacquard/components/site/scene-slot";
import { cssVars } from "@/flavors/jacquard/lib/css-vars";
import { logFloats, logWeave } from "@/flavors/jacquard/lib/scene/poses";
import { count } from "@/flavors/jacquard/lib/text";
import { cn } from "@/flavors/jacquard/lib/utils";
import { categoryYarn, yarnClass } from "@/flavors/jacquard/lib/weave";

import { sitePage } from "@/content/site";
import { getChangelog, getNow } from "@/lib/data";
import { groupByYear } from "@/lib/data/group-by-year";
import { updateCategoryLabels } from "@/lib/data/labels";
import { formatDate, formatShortDate } from "@/lib/format";
import { pageMetadata } from "@/lib/metadata";
import { pad2 } from "@/lib/pad2";
import { hrefProps } from "@/lib/safe-href";

const page = sitePage("/now");

export function generateMetadata(): Promise<Metadata> {
  return pageMetadata(page);
}

/** A shuttle, parked at the fell. */
function Shuttle({ className }: { className?: string }) {
  return (
    <svg
      aria-hidden
      viewBox="0 0 64 14"
      className={cn("h-3.5 w-16 overflow-visible", className)}
    >
      <path
        d="M2 7Q14 1 32 1Q50 1 62 7Q50 13 32 13Q14 13 2 7Z"
        className="fill-walnut"
      />
      <rect
        x="22"
        y="4.5"
        width="20"
        height="5"
        rx="2.5"
        className="fill-(--y)"
      />
    </svg>
  );
}

/**
 * Now as the fell of the cloth: what is on the loom are the shuttles parked
 * at the fell line, at the top; below it the log runs down as woven cloth,
 * one band per entry in its category's yarn and float, with a heading cord
 * at each year. The cloth itself hangs beside it, woven from the same log.
 */
export default async function NowPage() {
  const [now, changelog] = await Promise.all([getNow(), getChangelog()]);
  const years = groupByYear(changelog);
  const kinds = [...new Set(changelog.map((entry) => entry.category))];

  return (
    <Page>
      <CardHead
        card={6}
        kicker="Loom log"
        title={page.title}
        lede={page.description}
        facts={[
          `Updated ${formatDate(now.updatedAt)}`,
          `${count(changelog.length, "pick")} woven`,
        ]}
      />

      <section
        aria-labelledby="fell-heading"
        className="mx-auto mt-12 w-full max-w-[90rem] px-gutter"
      >
        <h2 id="fell-heading" className="flex items-center gap-4 label">
          The fell, where the weaving is now
          <span
            aria-hidden
            className="yarn h-1 flex-1 rounded-full [--y:var(--color-ink-soft)]"
          />
        </h2>
        <ol className="mt-6 grid gap-x-8 gap-y-6 md:grid-cols-2 xl:grid-cols-3">
          {now.items.map((item, i) => (
            <li
              key={item.text}
              className={cn(
                "grid content-start gap-2 border-l-2 border-(--y) pl-4",
                yarnClass[i % 2 === 0 ? "ui" : "lang"]
              )}
            >
              <span className="flex items-center gap-3 label">
                <Shuttle />
                Pick {pad2(i + 1)}
              </span>
              <p className="text-[1.1875rem] leading-snug">
                <NowItem item={item} />
              </p>
            </li>
          ))}
        </ol>
      </section>

      <div className="mx-auto mt-section grid w-full max-w-[90rem] gap-x-14 gap-y-10 px-gutter lg:grid-cols-[minmax(14rem,18rem)_minmax(0,1fr)]">
        <aside
          aria-label="The cloth on the loom"
          className="lg:sticky lg:top-6 lg:self-start"
        >
          <SceneSlot
            route="now"
            weave={logWeave(changelog)}
            caption="The log as cloth: one pick per entry, newest at the rod, each category in its own yarn and float."
            className="w-full max-w-[16rem] lg:max-w-none"
          />
          <ul className="mt-6 grid gap-2 border-t border-rule pt-4">
            {kinds.map((category) => {
              const [up, down] = logFloats[category];
              return (
                <li
                  key={category}
                  data-scene-item={`yarn:${categoryYarn[category]}`}
                  className={cn(
                    "grid grid-cols-[4rem_minmax(0,1fr)] items-center gap-3 font-mono text-[0.6875rem] tracking-[0.04em] text-ink-soft",
                    yarnClass[categoryYarn[category]]
                  )}
                >
                  <i
                    aria-hidden
                    className="float h-2"
                    style={cssVars({ "--up": up, "--down": down })}
                  />
                  {updateCategoryLabels[category]}, {up} over {down}
                </li>
              );
            })}
          </ul>
        </aside>

        <section
          id="log"
          aria-labelledby="log-heading"
          className="min-w-0 scroll-mt-8"
        >
          <div className="flex flex-wrap items-end justify-between gap-4">
            <h2 id="log-heading" className="text-h2">
              The log
            </h2>
            <nav aria-label="Years" className="flex flex-wrap gap-x-5">
              {years.map((year) => (
                <a
                  key={year.year}
                  href={`#log-${year.year}`}
                  className="thread-link inline-flex min-h-11 items-center font-mono text-sm"
                >
                  {year.year}
                </a>
              ))}
            </nav>
          </div>
          {years.map((year) => (
            <section
              key={year.year}
              aria-labelledby={`log-${year.year}`}
              className="mt-8"
            >
              <h3
                id={`log-${year.year}`}
                className="flex scroll-mt-8 items-center gap-4 text-h3"
              >
                {year.year}
                <span
                  aria-hidden
                  className="yarn h-1.5 flex-1 rounded-full [--y:var(--color-walnut)]"
                />
              </h3>
              <ol className="mt-2">
                {year.entries.map((entry) => {
                  const n = changelog.length - changelog.indexOf(entry);
                  const [up, down] = logFloats[entry.category];
                  const yarn = categoryYarn[entry.category];
                  return (
                    <li
                      key={entry.id}
                      className={cn(
                        "grid gap-x-5 gap-y-1.5 border-b border-rule py-4 sm:grid-cols-[5.5rem_minmax(0,1fr)_minmax(8rem,10rem)] sm:items-baseline",
                        yarnClass[yarn]
                      )}
                    >
                      <time
                        dateTime={entry.date}
                        className="font-mono text-sm text-ink-soft"
                      >
                        {formatShortDate(entry.date)}
                      </time>
                      <p className="leading-snug">
                        {entry.link ? (
                          <a {...hrefProps(entry.link)} className="thread-link">
                            {entry.text}
                          </a>
                        ) : (
                          entry.text
                        )}
                      </p>
                      <span
                        data-scene-item={`yarn:${yarn}`}
                        className="grid gap-1.5 label sm:justify-items-end"
                      >
                        <i
                          aria-hidden
                          className="float h-1.5 w-full max-w-[8rem]"
                          style={cssVars({ "--up": up, "--down": down })}
                        />
                        <span className="whitespace-nowrap">
                          {updateCategoryLabels[entry.category]}
                          <span className="sr-only">,</span> · Pick {pad2(n)}
                        </span>
                      </span>
                    </li>
                  );
                })}
              </ol>
            </section>
          ))}
        </section>
      </div>
    </Page>
  );
}
