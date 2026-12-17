import type { Metadata } from "next";
import { FigureDefs } from "@/flavors/ringdown/components/harmonograph/figure-defs";
import { Instrument } from "@/flavors/ringdown/components/harmonograph/instrument";
import { Plates } from "@/flavors/ringdown/components/harmonograph/plates";
import { Page } from "@/flavors/ringdown/components/site/page";
import { Container } from "@/flavors/ringdown/components/ui/container";
import { PageHeader } from "@/flavors/ringdown/components/ui/page-header";
import { SectionHead } from "@/flavors/ringdown/components/ui/section-head";
import { collection, yearSpan } from "@/flavors/ringdown/lib/collection";

import { sitePage } from "@/content/site";
import { getProjects } from "@/lib/data";
import { pageMetadata } from "@/lib/metadata";

const page = sitePage("/projects");

export function generateMetadata(): Promise<Metadata> {
  return pageMetadata(page);
}

const READING: { term: string; reading: string }[] = [
  {
    term: "Ratio, from the tools",
    reading:
      "One tool swings the pen's two pendulums in unison; each tool more tunes them to a less simple ratio, from 2 : 1 to 7 : 4. A small mistuning makes the figure turn as it shrinks.",
  },
  {
    term: "Damping, from the status",
    reading:
      "Active work lifts the pen while the swing is still wide; work in progress, part way down; maintained work, well down; archived work winds almost to rest.",
  },
  {
    term: "Length, from the years",
    reading:
      "The pen stays down thirty swings, and ten more for every year the project has run to the newest in the catalogue.",
  },
  {
    term: "Phase, from the name",
    reading:
      "Where each pendulum starts is read from the project's name, so a figure is always drawn the same.",
  },
  {
    term: "A third pendulum",
    reading:
      "A featured project hangs the table on a pendulum too, which carries the card round in a slow orbit: loops within the loops.",
  },
];

/** Every plate, with the instrument beside them drawing the one pointed at. */
export default async function ProjectsPage() {
  const c = collection(await getProjects());
  const count = c.figures.length;
  const swings = c.figures.reduce((n, f) => n + f.swings, 0);
  return (
    <Page>
      <FigureDefs figures={c.figures} />
      <PageHeader
        part="The plates"
        title="Projects"
        lede={page.description}
        meta={[
          { label: "Plates", value: count },
          { label: "Swings drawn", value: swings },
          { label: "Years", value: yearSpan(c) },
        ]}
      />

      <Container
        as="section"
        aria-labelledby="reading-heading"
        className="mt-[clamp(3rem,1.5rem+4vw,6rem)]"
      >
        <SectionHead
          id="reading-heading"
          kicker="Key to the plates"
          title="How a figure is read"
          size="h3"
          className="border-b-0 pb-0"
        />
        <dl className="mt-8 grid gap-x-8 gap-y-6 border-t border-line pt-5 text-sm sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
          {READING.map((row) => (
            <div key={row.term} className="print-keep">
              <dt className="text-ink">{row.term}</dt>
              <dd className="mt-1 text-soft">{row.reading}</dd>
            </div>
          ))}
        </dl>
      </Container>

      <Container
        as="section"
        aria-label="The plates"
        className="mt-section grid gap-x-14 gap-y-12 lg:grid-cols-12 print:block"
      >
        <div className="lg:col-span-5">
          <Instrument
            sources={c.sources}
            figures={c.figures}
            focus={count > 0 ? 0 : -1}
            route="projects"
            idPrefix="index"
            number={2}
            shape="tall"
            className="rd-pinned lg:sticky lg:top-6"
          />
        </div>
        <div className="lg:col-span-7 print:mt-10">
          {count > 0 ? (
            <Plates
              plates={c.plates}
              className="grid-cols-2 gap-x-5 gap-y-12 lg:gap-x-10 lg:gap-y-16"
            />
          ) : (
            <p className="text-soft">No plates yet: the card is blank.</p>
          )}
        </div>
      </Container>
    </Page>
  );
}
