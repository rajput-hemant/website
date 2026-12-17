import type { Metadata } from "next";
import {
  ChamberPlate,
  PlateLoupe,
} from "@/flavors/fiducial/components/chamber/chamber-plate";
import { EventKey } from "@/flavors/fiducial/components/chamber/event-key";
import { Page } from "@/flavors/fiducial/components/site/page";
import { Container } from "@/flavors/fiducial/components/ui/container";
import { PageHeader } from "@/flavors/fiducial/components/ui/page-header";
import { SectionHead } from "@/flavors/fiducial/components/ui/section-head";
import {
  REGIME_NAME,
  STATUS_NAME,
  type Regime,
} from "@/flavors/fiducial/lib/chamber/events";
import {
  capital,
  collection,
  plural,
  yearSpan,
} from "@/flavors/fiducial/lib/collection";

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

/** Every event on the plate, with the scanning log that names it. */
export default async function ProjectsPage() {
  const c = collection(await getProjects());
  const count = c.events.length;
  const tracks = c.events.reduce((n, e) => n + e.prongs + (e.vee ? 2 : 0), 0);
  return (
    <Page>
      <PageHeader
        part="The events"
        title="Projects"
        lede={page.description}
        meta={[
          { label: "Events", value: count },
          { label: "Tracks", value: tracks },
          { label: "Exposed", value: yearSpan(c) },
        ]}
      />

      <figure className="fd-figure mt-[clamp(2.5rem,1rem+4vw,5rem)]">
        <ChamberPlate
          sources={c.sources}
          route="projects"
          idPrefix="index"
          view={2}
        />
        <figcaption className="mt-5 max-w-[60ch] text-sm text-soft">
          <span className="text-ink">Plate II.</span>{" "}
          {capital(plural(count, "event"))}, one per project, numbered as the
          log below lists them, with {tracks} tracks between them.
        </figcaption>
      </figure>

      <Container
        as="section"
        aria-labelledby="key-heading"
        className="mt-section grid gap-x-12 gap-y-10 lg:grid-cols-12"
      >
        <div className="lg:col-span-12">
          <SectionHead
            id="key-heading"
            kicker="Scanning log"
            title="How an event is read"
            size="h3"
            className="border-b-0 pb-0"
          />
          <dl className="mt-8 grid gap-4 border-t border-line pt-5 text-sm sm:grid-cols-2 lg:grid-cols-3 lg:gap-x-8 xl:grid-cols-5">
            {READING.map((row) => (
              <div key={row.status}>
                <dt className="label text-ink">
                  {STATUS_NAME[row.status]}: {REGIME_NAME[row.regime]}
                </dt>
                <dd className="mt-1 text-soft">{row.reading}</dd>
              </div>
            ))}
            <div>
              <dt className="label text-ink">Prongs and a V</dt>
              <dd className="mt-1 text-soft">
                A pair of tracks for every three tools the project names, always
                an even number, as charge is kept. A featured project also
                throws a neutral particle that decays in flight into a V.
              </dd>
            </div>
          </dl>
        </div>
        <div className="max-lg:hidden lg:col-span-4">
          <PlateLoupe
            sources={c.sources}
            idPrefix="index"
            view={4}
            className="sticky top-8"
          />
        </div>
        <EventKey entries={c.entries} className="lg:col-span-8" />
      </Container>
    </Page>
  );
}
