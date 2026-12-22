import type { Metadata } from "next";
import { RevisionLayers } from "@/flavors/survey/components/now/revision-layers";
import { BandLettering } from "@/flavors/survey/components/sheet/band-lettering";
import { GroundBand } from "@/flavors/survey/components/sheet/ground-band";
import { SheetHead } from "@/flavors/survey/components/sheet/sheet-head";
import { Page } from "@/flavors/survey/components/site/page";
import { Container } from "@/flavors/survey/components/ui/container";
import { RowFilter } from "@/flavors/survey/components/ui/row-filter";
import { monthLabel, SHEET } from "@/flavors/survey/lib/relief";
import { getRelief } from "@/flavors/survey/lib/sheet";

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

// Padded top and bottom, so a one-line link is a 24px target.
const linkClass =
  "py-[3px] underline decoration-revision/50 underline-offset-[0.3em] fine:hover:text-revision";

/** Revision notes: this edition's changes in purple, then every earlier revision by year. */
export default async function NowPage() {
  const [now, changelog, relief] = await Promise.all([
    getNow(),
    getChangelog(),
    getRelief(),
  ]);
  const years = groupByYear(changelog);
  const current = relief.summits.find((s) => s.current);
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
      <SheetHead
        current="/now"
        place="Revision notes"
        title={page.title}
        lede={page.description}
        facts={[
          {
            label: "Revised",
            value: (
              <span className="text-revision">{formatDate(now.updatedAt)}</span>
            ),
          },
          { label: "Earlier revisions", value: changelog.length },
        ]}
      />

      <Container
        as="section"
        id="position"
        aria-labelledby="position-heading"
        className="mt-10 grid gap-x-12 gap-y-8 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]"
      >
        <div>
          <h2
            id="position-heading"
            className="spaced text-h3 tracking-[0.2em] text-revision"
          >
            Revised this edition
          </h2>
          <p className="mt-3 max-w-[40ch] font-serif text-ink-soft italic">
            Overprinted in purple, as a sheet marks what changed since its last
            edition.
          </p>
        </div>
        <ol className="grid gap-y-6">
          {now.items.map((item, i) => (
            <li
              key={item.text}
              // Pointing at a revision strengthens its purple on the current summit.
              data-scene-item={current ? `role:${current.id}` : undefined}
              className="grid grid-cols-[2.5rem_minmax(0,1fr)] items-baseline gap-3 border-l-2 border-revision pl-4"
            >
              <span className="caps text-revision tabular-nums">
                R{pad2(i + 1)}
              </span>
              <p className="font-serif text-statement">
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
      </Container>

      <Container className="mt-section">
        <GroundBand
          relief={relief}
          route="now"
          whole
          caption="The whole sheet, revised to the coast"
          overlay={
            <>
              <BandLettering relief={relief} />
              <g data-revision-veil transform={`translate(${relief.coast} 0)`}>
                <rect
                  x={0}
                  y={0}
                  width={SHEET.W}
                  height={SHEET.H}
                  className="fill-ground"
                  opacity={0.72}
                />
                <path
                  d={`M0 0V${SHEET.H}`}
                  className="stroke-revision"
                  strokeWidth="2"
                  strokeDasharray="8 5"
                  vectorEffect="non-scaling-stroke"
                />
                {/* The month the survey stands at, printed at its line (the scrubber rewrites it). */}
                <text
                  data-revision-month
                  x={-6}
                  y={SHEET.Y0 + 14}
                  textAnchor="end"
                  className="halo fill-revision font-sans text-[12px] font-semibold tracking-[0.1em] tabular-nums max-sm:text-[19px]"
                >
                  {monthLabel(relief.today)}
                </text>
              </g>
            </>
          }
          instrument={
            <div
              data-instrument="revision"
              data-print="hide"
              data-roles={JSON.stringify(
                relief.summits.map(({ company, start, end }) => ({
                  company,
                  start,
                  end,
                }))
              )}
              data-from={relief.from}
              data-today={relief.today}
              data-yearw={relief.yearW}
            />
          }
        />
      </Container>

      <Container
        as="section"
        id="log"
        aria-labelledby="log-heading"
        className="mt-section"
      >
        <div className="flex flex-wrap items-end justify-between gap-6 border-b-[1.5px] border-rule-strong pb-3">
          <div>
            <p className="caps text-ink-faint">Earlier revisions</p>
            <h2
              id="log-heading"
              className="spaced mt-2 text-h3 tracking-[0.2em]"
            >
              What changed
            </h2>
          </div>
          <div className="flex items-end gap-5">
            <RevisionLayers
              years={years.map((y) => ({
                year: y.year,
                count: y.entries.length,
              }))}
              className="max-sm:hidden"
            />
            <nav aria-label="Years" className="flex flex-wrap gap-x-5">
              {years.map((year) => (
                <a
                  key={year.year}
                  href={`#log-${year.year}`}
                  data-year={year.year}
                  className="inline-flex min-h-11 items-center font-sans font-semibold tracking-[0.08em] tabular-nums underline decoration-contour underline-offset-[0.35em] fine:hover:text-water"
                >
                  {year.year}
                </a>
              ))}
            </nav>
          </div>
        </div>
        <RowFilter
          boardId="revisions"
          filterKey="category"
          label="Filter revisions by category"
          allLabel="All revisions"
          options={options}
          className="mt-6"
        />
        <div id="revisions" className="mt-6">
          <p aria-live="polite" className="sr-only">
            <span data-board-count>{changelog.length}</span> revisions shown
          </p>
          {years.map((year) => (
            <section
              key={year.year}
              data-filter-group
              aria-labelledby={`log-${year.year}`}
              className="grid gap-x-10 border-t-[1.5px] border-rule-strong md:grid-cols-[8rem_minmax(0,1fr)]"
            >
              <h3
                id={`log-${year.year}`}
                className="pt-4 font-sans text-h3 font-semibold tracking-[0.08em] tabular-nums"
              >
                {year.year}
              </h3>
              <ol>
                {year.entries.map((entry) => (
                  <li
                    key={entry.id}
                    data-category={entry.category}
                    className="grid gap-x-6 gap-y-1.5 border-b border-rule py-4 last:border-b-0 sm:grid-cols-[6rem_minmax(0,1fr)_auto] sm:items-baseline"
                  >
                    <time dateTime={entry.date} className="caps text-ink-faint">
                      {formatShortDate(entry.date)}
                    </time>
                    <p>
                      {entry.link ? (
                        <a
                          {...hrefProps(entry.link)}
                          className="py-[3px] underline decoration-contour underline-offset-[0.3em] fine:hover:text-water"
                        >
                          {entry.text}
                        </a>
                      ) : (
                        entry.text
                      )}
                    </p>
                    <span className="caps text-ink-soft">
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
