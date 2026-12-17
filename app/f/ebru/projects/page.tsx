import type { Metadata } from "next";
import { Bath } from "@/flavors/ebru/components/book/bath";
import { Plates } from "@/flavors/ebru/components/book/plates";
import { Page } from "@/flavors/ebru/components/site/page";
import { Container } from "@/flavors/ebru/components/ui/container";
import { PageHeader } from "@/flavors/ebru/components/ui/page-header";
import { collection, yearSpan } from "@/flavors/ebru/lib/collection";
import { FAMILIES } from "@/flavors/ebru/lib/marbling/sheet";

import { sitePage } from "@/content/site";
import { getProjects } from "@/lib/data";
import { pageMetadata } from "@/lib/metadata";

const page = sitePage("/projects");

export function generateMetadata(): Promise<Metadata> {
  return pageMetadata(page);
}

const READING: { term: string; reading: string }[] = [
  {
    term: "The pattern, from the status",
    reading:
      "Archived work is a plain stone (battal); maintained work is combed going and coming (gel-git, or chevron); active work is combed fine (nonpareil). Work in progress still floats: suminagashi, never combed.",
  },
  {
    term: "A step further",
    reading:
      "Five tools or more carry a sheet one step along the combs, and so does a feature: nonpareil becomes bouquet, and floating rings are turned into the nightingale's nest.",
  },
  {
    term: "The comb, from the tools",
    reading:
      "The more tools a project names, the finer the comb: tines from 15 mm apart down to 8.",
  },
  {
    term: "The stone, from the years",
    reading:
      "Every year a project sits before the newest in the book, its stone is thrown finer.",
  },
  {
    term: "The pots, from the name",
    reading:
      "Where each drop falls and which set of pots it is thrown from is read from the project's name, so a sheet is always pulled the same.",
  },
];

/** Every sample, with the bath beside them making the one pointed at. */
export default async function ProjectsPage() {
  const c = collection(await getProjects());
  const count = c.sheets.length;
  const families = new Set(c.sheets.map((sheet) => sheet.family)).size;
  return (
    <Page>
      <PageHeader
        part="The samples"
        title="Projects"
        lede={page.description}
        meta={[
          { label: "Sheets", value: count },
          {
            label: "Patterns",
            value: `${families} of ${Object.keys(FAMILIES).length}`,
          },
          { label: "Years", value: yearSpan(c) },
        ]}
        aside={
          <section aria-labelledby="reading-heading" className="lg:pt-1">
            <p className="label">Key to the samples</p>
            <h2 id="reading-heading" className="mt-3 text-h3">
              How a sheet is made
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
        aria-label="The samples"
        className="mt-[clamp(3rem,1.5rem+4vw,5rem)] grid gap-x-14 gap-y-12 lg:grid-cols-12 print:block"
      >
        <div className="lg:col-span-5">
          <Bath
            sources={c.sources}
            plates={c.plates}
            focus={count > 0 ? 0 : -1}
            route="projects"
            number={2}
            shape="tall"
            className="eb-pinned lg:sticky lg:top-6"
          />
        </div>
        <div className="lg:col-span-7 print:mt-10">
          {count > 0 ? (
            <Plates
              plates={c.plates}
              className="grid-cols-1 gap-x-8 gap-y-14 sm:grid-cols-2 lg:gap-x-10 lg:gap-y-16"
            />
          ) : (
            <p className="text-soft">No samples yet: the bath is clean.</p>
          )}
        </div>
      </Container>
    </Page>
  );
}
