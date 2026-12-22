import type { Metadata } from "next";
import { LogScrub } from "@/flavors/mission/components/now/log-scrub";
import { NowItem } from "@/flavors/mission/components/now/now-item";
import { ManualHead } from "@/flavors/mission/components/site/manual-head";
import { Page } from "@/flavors/mission/components/site/page";
import { SceneSlot } from "@/flavors/mission/components/site/scene-slot";
import { elapsed, flightPlan, monthLabel } from "@/flavors/mission/lib/flight";
import { boardFor } from "@/flavors/mission/lib/scene/poses";

import { sitePage } from "@/content/site";
import { getChangelog, getExperience, getNow, getProjects } from "@/lib/data";
import { groupByYear } from "@/lib/data/group-by-year";
import { updateCategoryLabels } from "@/lib/data/labels";
import { formatDate, monthIndex } from "@/lib/format";
import { pageMetadata } from "@/lib/metadata";
import { pad2 } from "@/lib/pad2";
import { hrefProps } from "@/lib/safe-href";

const page = sitePage("/now");

export function generateMetadata(): Promise<Metadata> {
  return pageMetadata(page);
}

/**
 * The downlink: the current status as a console, newest line last, then the
 * log on one axis of mission months beside the globe. Pointing at an entry
 * turns the globe to its month.
 */
export default async function NowPage() {
  const [now, changelog, experience, projects] = await Promise.all([
    getNow(),
    getChangelog(),
    getExperience(),
    getProjects(),
  ]);
  const flight = flightPlan(experience, projects, new Date());
  const years = groupByYear(changelog);
  const met = (date: string) => {
    const t = monthIndex(date) - flight.t0;
    return t < 0 ? "Pre-launch" : elapsed(t);
  };

  // The log on one axis of mission months, newest first; a marker heads each new month.
  const months = new Map<number, number>();
  for (const entry of changelog) {
    const t = monthIndex(entry.date) - flight.t0;
    months.set(t, (months.get(t) ?? 0) + 1);
  }
  const firstOfYear = new Set(years.map((year) => year.entries[0]?.id));
  const monthOf = (i: number) => {
    const entry = changelog[i];
    return entry ? monthIndex(entry.date) - flight.t0 : null;
  };

  return (
    <Page>
      <ManualHead
        section="6.0"
        job="Downlink · status report"
        title={page.title}
        lede={page.description}
        facts={[
          { label: "Filed", value: formatDate(now.updatedAt) },
          { label: "Mission time", value: met(now.updatedAt) },
          { label: "Log", value: `${changelog.length} entries` },
        ]}
      />

      <section
        aria-labelledby="current-heading"
        className="mx-auto mt-10 w-full max-w-[90rem] px-gutter"
      >
        <div className="console">
          <h2 id="current-heading" className="console-head">
            <span>Downlink · current status</span>
            <span>
              Filed {formatDate(now.updatedAt)} · {met(now.updatedAt)}
            </span>
          </h2>
          <ol className="console-lines">
            {now.items.map((item, i) => (
              <li key={item.text} style={{ animationDelay: `${i * 140}ms` }}>
                <span aria-hidden className="console-stamp">
                  SR-{pad2(i + 1)} &gt;
                </span>
                <p>
                  <NowItem item={item} />
                </p>
              </li>
            ))}
          </ol>
          <p aria-hidden className="console-prompt">
            <span>&gt;</span> <i />
          </p>
        </div>
      </section>

      <section
        id="log"
        aria-labelledby="log-heading"
        className="mx-auto mt-section grid w-full max-w-[90rem] scroll-mt-8 gap-x-8 gap-y-10 px-gutter lg:grid-cols-12"
      >
        <div className="min-w-0 lg:col-span-7">
          <h2 id="log-heading" className="dossier-title">
            <b>6.2</b> Mission log, on the mission clock
          </h2>
          <nav aria-label="Years" className="mt-3 flex flex-wrap gap-x-5">
            {years.map((year) => (
              <a
                key={year.year}
                href={`#log-${year.year}`}
                className="rule-link inline-flex min-h-11 items-center font-mono text-sm"
              >
                {year.year}
              </a>
            ))}
          </nav>
          <ol id="mission-log" className="log-axis">
            {changelog.map((entry, i) => {
              const t = monthIndex(entry.date) - flight.t0;
              const head = i === 0 || monthOf(i - 1) !== t;
              const n = changelog.length - changelog.indexOf(entry);
              const year = entry.date.slice(0, 4);
              return (
                <li
                  key={entry.id}
                  data-log-t={t}
                  data-head={head ? "" : undefined}
                  className="log-entry"
                >
                  {firstOfYear.has(entry.id) ? (
                    <h3 id={`log-${year}`} className="sr-only scroll-mt-8">
                      {year}
                    </h3>
                  ) : null}
                  {head ? (
                    <p aria-hidden className="log-month">
                      <b>{met(entry.date)}</b>
                      <span>
                        {monthLabel(flight, t)}
                        {(months.get(t) ?? 0) > 1
                          ? ` · ${months.get(t)} entries`
                          : ""}
                      </span>
                    </p>
                  ) : null}
                  <div className="log-body">
                    <time dateTime={entry.date} className="label">
                      {formatDate(entry.date)}
                    </time>
                    <p className="leading-snug">
                      {entry.link ? (
                        <a {...hrefProps(entry.link)} className="rule-link">
                          {entry.text}
                        </a>
                      ) : (
                        entry.text
                      )}
                    </p>
                    <span className="label whitespace-nowrap">
                      {updateCategoryLabels[entry.category]}
                      <span className="sr-only">,</span> · LOG-{pad2(n)}
                    </span>
                  </div>
                </li>
              );
            })}
          </ol>
          <LogScrub target="mission-log" />
        </div>
        <div className="lg:col-span-5">
          <SceneSlot
            route="now"
            board={boardFor(flight)}
            title="Orbits at the entry"
            caption="Point at an entry: the globe turns to that month, and the phases on board light."
            className="mx-auto max-w-[26rem] lg:sticky lg:top-6 lg:max-w-none"
            stageClassName="aspect-square lg:aspect-auto lg:h-[min(34rem,calc(100svh-10rem))]"
          />
        </div>
      </section>
    </Page>
  );
}
