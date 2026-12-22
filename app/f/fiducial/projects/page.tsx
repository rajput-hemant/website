import type { Metadata } from "next";
import { EventGlyph } from "@/flavors/fiducial/components/chamber/event-glyph";
import { Page } from "@/flavors/fiducial/components/site/page";
import { ScanLog } from "@/flavors/fiducial/components/table/scan-log";
import { ScanTable } from "@/flavors/fiducial/components/table/scan-table";
import {
  chamberEvents,
  REGIME_NAME,
  STATUS_NAME,
  type Regime,
} from "@/flavors/fiducial/lib/chamber/events";
import { collection, yearSpan } from "@/flavors/fiducial/lib/collection";

import { sitePage } from "@/content/site";
import { getProjects } from "@/lib/data";
import { pageMetadata } from "@/lib/metadata";

const page = sitePage("/projects");

export function generateMetadata(): Promise<Metadata> {
  return pageMetadata(page);
}

const READING: { status: string; regime: Regime; reading: string }[] = [
  {
    status: "active",
    regime: "fast",
    reading: "Long, stiff tracks that run off the plate: work still under way.",
  },
  {
    status: "wip",
    regime: "stopping",
    reading: "One track ends short in a dense blob: it is still being made.",
  },
  {
    status: "maintained",
    regime: "steady",
    reading: "Broad curves that carry on: kept and looked after.",
  },
  {
    status: "archived",
    regime: "spent",
    reading: "Slow tracks that wind down into spirals: at rest.",
  },
];

/** A sample event for each reading, drawn by the same model as the plate. */
const SAMPLES = chamberEvents([
  ...READING.map((row) => ({
    slug: `sample-${row.status}`,
    name: "",
    status: row.status,
    year: null,
    stack: 7,
    featured: false,
  })),
  {
    slug: "sample-vee",
    name: "",
    status: "maintained",
    year: null,
    stack: 4,
    featured: true,
  },
]);

/**
 * The projects index is the scanning table: the whole frame laid on the
 * table to be moved, magnified and read under the reticle, with the
 * scanning log of every event beside it.
 */
export default async function ProjectsPage() {
  const c = collection(await getProjects());
  const count = c.events.length;
  const tracks = c.events.reduce((n, e) => n + e.prongs + (e.vee ? 2 : 0), 0);
  const vee = SAMPLES[4];
  return (
    <Page>
      <section aria-labelledby="table-title" className="fd-table">
        <div className="fd-table-inner">
          <div className="fd-table-head">
            <h1 id="table-title" className="fd-table-title">
              Projects
            </h1>
            <p className="fd-table-lede">{page.description}</p>
            <dl className="fd-table-counts">
              <div>
                <dt>Events</dt>
                <dd>{count}</dd>
              </div>
              <div>
                <dt>Tracks</dt>
                <dd>{tracks}</dd>
              </div>
              <div>
                <dt>Exposed</dt>
                <dd>{yearSpan(c)}</dd>
              </div>
            </dl>
          </div>
          <div className="fd-table-work">
            <ScanTable
              sources={c.sources}
              events={c.events}
              label="Scanning table: the plate of every project"
              idPrefix="table"
            />
            <aside
              aria-labelledby="log-heading"
              data-fd-log=""
              className="fd-log"
            >
              <h2 id="log-heading" className="fd-log-heading">
                <span>Scanning log</span>
                <span aria-hidden className="figures">
                  {count} {count === 1 ? "event" : "events"}
                </span>
              </h2>
              {count > 0 ? (
                <ScanLog projects={c.projects} events={c.events} />
              ) : (
                <p className="fd-log-empty">
                  The chamber was pulsed and the frame is clear. No event has
                  been logged yet.
                </p>
              )}
            </aside>
          </div>
        </div>
      </section>

      <section
        aria-labelledby="reading-heading"
        className="fd-reading mx-auto max-w-[96rem] px-gutter"
      >
        <h2 id="reading-heading" className="label text-ink">
          How an event is read
        </h2>
        <dl className="fd-reading-card">
          {READING.map((row, i) => {
            const sample = SAMPLES[i];
            return (
              <div key={row.status}>
                <dt className="label text-ink">
                  {sample ? (
                    <EventGlyph event={sample} className="fd-reading-glyph" />
                  ) : null}
                  {STATUS_NAME[row.status]}: {REGIME_NAME[row.regime]}
                </dt>
                <dd className="mt-1 text-sm text-soft">{row.reading}</dd>
              </div>
            );
          })}
          <div>
            <dt className="label text-ink">
              {vee ? (
                <EventGlyph event={vee} className="fd-reading-glyph" />
              ) : null}
              Prongs and a V
            </dt>
            <dd className="mt-1 text-sm text-soft">
              A pair of tracks for every three tools the project names, always
              an even number, as charge is kept. A featured project also throws
              a neutral particle that decays in flight into a V.
            </dd>
          </div>
        </dl>
      </section>
    </Page>
  );
}
