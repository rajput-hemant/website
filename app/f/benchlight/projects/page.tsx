import type { Metadata } from "next";
import { Bench } from "@/flavors/benchlight/components/bench/bench";
import { SignCards } from "@/flavors/benchlight/components/bench/cards";
import { Page } from "@/flavors/benchlight/components/site/page";
import { Container } from "@/flavors/benchlight/components/ui/container";
import { PageHeader } from "@/flavors/benchlight/components/ui/page-header";
import { collection, yearSpan } from "@/flavors/benchlight/lib/collection";
import { FILLS, metres } from "@/flavors/benchlight/lib/neon/sign";

import { sitePage } from "@/content/site";
import { getProjects } from "@/lib/data";
import { pageMetadata } from "@/lib/metadata";

const page = sitePage("/projects");

export function generateMetadata(): Promise<Metadata> {
  return pageMetadata(page);
}

const READING: { term: string; reading: string }[] = [
  {
    term: "The gas and glass, from the status",
    reading:
      "Active work is neon in clear glass, red-orange. Maintained work is argon with a drop of mercury, blue. Work in progress is the same gas through a warm white phosphor; archived work glows green through canary glass.",
  },
  {
    term: "The bore, from the tools",
    reading:
      "A project naming two tools or fewer is bent in 10 mm tube, three or four in 12 mm, five or more in 15 mm.",
  },
  {
    term: "The legend, from the name",
    reading:
      "The name is bent in one line, or two, from a single-line letter; a name too long for two lines is bent as a monogram of its initials.",
  },
  {
    term: "A swash, for a feature",
    reading:
      "A featured project carries a swash under its name in a second gas, on its own pair of electrodes.",
  },
  {
    term: "Back-bends, painted out",
    reading:
      "Where the tube passes from one stroke to the next it drops behind the face and is painted black, as a bender blocks out the runs that should not show.",
  },
];

/** Every job, with the bench beside them firing up the one pointed at. */
export default async function ProjectsPage() {
  const c = collection(await getProjects());
  const count = c.signs.length;
  const fills = new Set(c.signs.map((sign) => sign.fill.key)).size;
  const tube = c.signs.reduce((sum, sign) => sum + sign.stats.tube, 0);
  return (
    <Page>
      <PageHeader
        part="The signs"
        title="Projects"
        lede={page.description}
        meta={[
          { label: "Signs", value: count },
          {
            label: "Gases and glass",
            value: `${fills} of ${Object.keys(FILLS).length}`,
          },
          { label: "Tube", value: metres(tube) },
          { label: "Years", value: yearSpan(c) },
        ]}
        aside={
          <section aria-labelledby="reading-heading" className="lg:pt-1">
            <p className="label">The work order</p>
            <h2 id="reading-heading" className="mt-3 text-h3">
              How a sign is specified
            </h2>
            <dl className="mt-6 grid gap-x-8 gap-y-5 border-t border-line pt-5 text-sm sm:grid-cols-2">
              {READING.map((row) => (
                <div key={row.term} className="print-keep">
                  <dt className="text-ink">{row.term}</dt>
                  <dd className="mt-1 text-soft">{row.reading}</dd>
                </div>
              ))}
            </dl>
          </section>
        }
      />

      <Container
        as="section"
        aria-label="The signs"
        className="mt-[clamp(3rem,1.5rem+4vw,5rem)] grid gap-x-14 gap-y-12 lg:grid-cols-12 print:block"
      >
        <div className="lg:col-span-5">
          <Bench
            sources={c.sources}
            signs={c.signs}
            focus={count > 0 ? 0 : -1}
            route="projects"
            number={2}
            shape="tall"
            className="bn-pinned lg:sticky lg:top-6"
          />
        </div>
        <div className="lg:col-span-7 print:mt-10">
          {count > 0 ? (
            <SignCards
              cards={c.cards}
              className="grid-cols-1 gap-x-8 gap-y-14 sm:grid-cols-2 lg:gap-x-10 lg:gap-y-16"
            />
          ) : (
            <p className="text-soft">No jobs yet: the bench is clear.</p>
          )}
        </div>
      </Container>
    </Page>
  );
}
