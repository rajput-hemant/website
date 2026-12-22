import type { Metadata } from "next";
import { TurnCaption } from "@/flavors/calibre/components/case/turn-caption";
import { Bezel } from "@/flavors/calibre/components/dial/bezel";
import { Timegrapher } from "@/flavors/calibre/components/rate/timegrapher";
import { Page } from "@/flavors/calibre/components/site/page";
import { SceneSlot } from "@/flavors/calibre/components/site/scene-slot";
import { Container } from "@/flavors/calibre/components/ui/container";
import { linkClass } from "@/flavors/calibre/components/ui/link-class";
import { HZ, VPH } from "@/flavors/calibre/lib/movement";
import { encodeBoard } from "@/flavors/calibre/lib/scene/poses";

import { sitePage } from "@/content/site";
import { getChangelog, getNow, getProjects } from "@/lib/data";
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

/**
 * The rate log. What is running now sits beside the balance wheel; the
 * timegrapher reads the whole log as beat marks across the years; then
 * every dated entry, by year.
 */
export default async function NowPage() {
  const [now, changelog, projects] = await Promise.all([
    getNow(),
    getChangelog(),
    getProjects(),
  ]);
  const years = groupByYear(changelog);

  return (
    <Page>
      <Container className="pt-6 md:pt-8">
        <div className="grid items-end gap-x-12 gap-y-3 border-b border-line pb-5 lg:grid-cols-[auto_minmax(0,1fr)]">
          <div>
            <p className="spec">
              Rate log · regulated {formatDate(now.updatedAt)}
            </p>
            <h1 className="mt-2 font-display text-[clamp(2.75rem,2rem+3vw,4.75rem)] leading-[0.9]">
              {page.title}
            </h1>
          </div>
          <p className="max-w-[46ch] text-lead text-soft lg:justify-self-end lg:text-right">
            {page.description}
          </p>
        </div>
      </Container>

      <Container
        as="section"
        aria-labelledby="line-heading"
        className="mt-8 md:mt-10"
      >
        <div className="grid items-center gap-x-14 gap-y-10 lg:grid-cols-[minmax(0,30rem)_minmax(0,1fr)]">
          {/* The movement's own balance, square on, beating in bursts. */}
          <figure className="m-0">
            <Bezel
              prints={[
                "Rate log",
                `${new Intl.NumberFormat("en-US").format(VPH)} vph`,
                `${HZ} Hz`,
                `${changelog.length} entries`,
              ]}
              className="mx-auto max-w-[min(30rem,calc(100svh-17rem))]"
            >
              <SceneSlot
                route="now"
                board={encodeBoard({ jewels: projects.length, lit: 0 })}
              />
            </Bezel>
            <TurnCaption lead="The balance, beating" className="mt-4" />
          </figure>
          <div className="min-w-0">
            <h2
              id="line-heading"
              className="font-display text-[clamp(2rem,1.4rem+2vw,3rem)] leading-none"
            >
              Running <em className="font-display-italic">now</em>
            </h2>
            <ol className="mt-6 grid gap-x-10 xl:grid-cols-2">
              {now.items.map((item, i) => (
                <li
                  key={item.text}
                  className="grid grid-cols-[3rem_minmax(0,1fr)] items-baseline gap-3 border-b border-line py-4"
                >
                  <span
                    aria-hidden
                    className="numeral-italic text-[1.5rem] text-soft"
                  >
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
          </div>
        </div>
      </Container>

      <Container
        as="section"
        id="log"
        aria-labelledby="log-heading"
        className="mt-section scroll-mt-20"
      >
        <div className="flex flex-wrap items-baseline justify-between gap-4 border-b border-line-strong pb-4">
          <h2
            id="log-heading"
            className="font-display text-[clamp(2rem,1.4rem+2vw,3rem)] leading-none"
          >
            The <em className="font-display-italic">log</em>
          </h2>
          <nav aria-label="Years" className="flex flex-wrap gap-x-4">
            {years.map((year) => (
              <a
                key={year.year}
                href={`#log-${year.year}`}
                className={`inline-flex min-h-11 items-center font-medium ${linkClass}`}
              >
                {year.year}
              </a>
            ))}
          </nav>
        </div>
        {changelog.length > 0 ? (
          <Timegrapher
            entries={changelog}
            order={Object.keys(updateCategoryLabels)}
            labels={updateCategoryLabels}
            className="mt-8 mb-12"
          />
        ) : null}
        <div data-scene-section>
          {years.map((year) => (
            <section
              key={year.year}
              aria-labelledby={`log-${year.year}`}
              className="grid gap-x-6 border-b border-line-strong md:grid-cols-[8rem_minmax(0,1fr)]"
            >
              <h3
                id={`log-${year.year}`}
                className="scroll-mt-24 pt-4 numeral-italic text-[1.75rem]"
              >
                {year.year}
              </h3>
              <ol>
                {year.entries.map((entry) => (
                  <li
                    key={entry.id}
                    id={`entry-${entry.id}`}
                    data-log-entry
                    className="grid scroll-mt-24 gap-x-5 gap-y-1 border-b border-line py-4 last:border-b-0 sm:grid-cols-[6rem_minmax(0,1fr)_7rem] sm:items-baseline"
                  >
                    <time dateTime={entry.date} className="spec text-ink!">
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
                    <span className="spec sm:text-right">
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
