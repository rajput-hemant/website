import type { Metadata } from "next";
import { Scintillator } from "@/flavors/fiducial/components/now/scintillator";
import { Page } from "@/flavors/fiducial/components/site/page";
import { PointerLean } from "@/flavors/fiducial/components/site/pointer-lean";
import { Container } from "@/flavors/fiducial/components/ui/container";
import { linkClass } from "@/flavors/fiducial/components/ui/link-class";
import { filmNumbers } from "@/flavors/fiducial/lib/chamber/model";
import { collection, pad2 } from "@/flavors/fiducial/lib/collection";

import { sitePage } from "@/content/site";
import { getChangelog, getNow, getProjects } from "@/lib/data";
import { groupByYear } from "@/lib/data/group-by-year";
import { updateCategoryLabels } from "@/lib/data/labels";
import { formatDate, formatShortDate } from "@/lib/format";
import { pageMetadata } from "@/lib/metadata";
import { hrefProps } from "@/lib/safe-href";

const page = sitePage("/now");

export function generateMetadata(): Promise<Metadata> {
  return pageMetadata(page);
}

/** In the studio: what is in hand now, then every dated entry in the log, by year. */
export default async function NowPage() {
  const [now, changelog, projects] = await Promise.all([
    getNow(),
    getChangelog(),
    getProjects(),
  ]);
  const { roll } = filmNumbers(collection(projects).sources);
  const years = groupByYear(changelog);

  return (
    <Page>
      <section aria-labelledby="now-title" className="fd-lightbox-wrap">
        <PointerLean
          className="fd-lightbox"
          target=".fd-lightbox-frame"
          degrees={4}
        >
          <div className="fd-lightbox-frame">
            {/* The lamp's glint, moved by transform alone (pointer-lean.tsx). */}
            <span aria-hidden className="fd-lightbox-glint">
              <span data-glint />
            </span>
            <p aria-hidden className="fd-lightbox-edge">
              <span>Roll {roll} · the current frame</span>
              <span>
                {changelog.length} entries · updated {formatDate(now.updatedAt)}
              </span>
            </p>
            <div className="fd-lightbox-head">
              <h1 id="now-title" className="fd-pencil-title">
                <span>{page.title}</span>
                <svg
                  aria-hidden
                  focusable="false"
                  viewBox="0 0 200 100"
                  preserveAspectRatio="none"
                  className="fd-pencil-loop"
                >
                  <path
                    d="M30 58C18 28 70 9 112 11c48 2 82 22 74 50-7 26-62 36-105 32C40 89 12 72 22 46"
                    pathLength={1}
                  />
                </svg>
              </h1>
              <p className="fd-lightbox-lede">{page.description}</p>
            </div>
            <h2 className="fd-notes-title">In hand, pencilled on the frame</h2>
            <div className="fd-scint-wrap">
              <ol className="fd-notes">
                {now.items.map((item, i) => (
                  <li key={item.text} className="fd-notes-note">
                    <span aria-hidden className="fd-notes-ring">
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
              <Scintillator
                label="Scintillator paddles, one per year of the film"
                years={years.map((y) => ({
                  year: y.year,
                  count: y.entries.length,
                }))}
              />
            </div>
          </div>
        </PointerLean>
      </section>

      <Container
        as="section"
        id="log"
        aria-labelledby="log-heading"
        className="mt-section scroll-mt-8"
      >
        <div className="fd-roll-head">
          <h2 id="log-heading" className="fd-runs-title">
            <span className="label">Dated entries, by year</span>
            The film so far
          </h2>
          <nav aria-label="Years" className="flex flex-wrap gap-x-4">
            {years.map((year) => (
              <a
                key={year.year}
                href={`#log-${year.year}`}
                className={`inline-flex min-h-11 items-center font-medium figures ${linkClass}`}
              >
                {year.year}
              </a>
            ))}
          </nav>
        </div>
        <div data-scene-section>
          {years.map((year) => (
            <section
              key={year.year}
              aria-labelledby={`log-${year.year}`}
              className="fd-roll"
            >
              <h3 id={`log-${year.year}`} className="fd-roll-year">
                {year.year}
              </h3>
              <ol>
                {year.entries.map((entry) => (
                  <li key={entry.id} className="fd-roll-entry">
                    <time
                      dateTime={entry.date}
                      className="text-sm text-soft figures"
                    >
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
                    <span className="label sm:text-right">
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
