import type { Metadata } from "next";
import { FanDeck } from "@/flavors/ebru/components/fan/fan-deck";
import { Page } from "@/flavors/ebru/components/site/page";
import { collection, pad2, yearSpan } from "@/flavors/ebru/lib/collection";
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

/**
 * Every sample as a fan deck: the blades are the projects list, the card
 * beside them reads the blade under the hand, and the key below says how
 * each sheet was read from its project.
 */
export default async function ProjectsPage() {
  const c = collection(await getProjects());
  const count = c.sheets.length;
  const families = new Set(c.sheets.map((sheet) => sheet.family)).size;
  return (
    <Page>
      <div className="eb-figure pt-[clamp(1.5rem,0.5rem+3vw,3.5rem)]">
        <header className="grid gap-x-12 gap-y-3 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)] lg:items-end">
          <h1 className="text-title">
            Projects
            <span className="sr-only">: the sample fan</span>
          </h1>
          <p className="max-w-[40ch] text-soft">
            {page.description}{" "}
            <span className="label whitespace-nowrap">
              {count > 0 ? `Nos. 01 to ${pad2(count)}` : "No samples yet"} ·{" "}
              {families} of {Object.keys(FAMILIES).length} patterns ·{" "}
              {yearSpan(c)}
            </span>
          </p>
        </header>
        {count > 0 ? (
          <FanDeck c={c} className="mt-6" />
        ) : (
          <p className="mt-10 text-soft">No samples yet: the bath is clean.</p>
        )}
      </div>

      <section
        aria-labelledby="reading-heading"
        className="eb-figure print-keep mt-section"
      >
        <div className="grid gap-x-12 gap-y-6 border-t border-line-strong pt-6 lg:grid-cols-[14rem_minmax(0,1fr)]">
          <div>
            <p className="label">Key to the fan</p>
            <h2 id="reading-heading" className="mt-2 text-h3">
              How a sheet is made
            </h2>
          </div>
          <dl className="grid gap-x-8 gap-y-6 text-sm sm:grid-cols-2 xl:grid-cols-5">
            {READING.map((row, i) => (
              <div key={row.term} className="print-keep">
                <dt className="text-ink">
                  <span className="mr-2 label text-accent">{pad2(i + 1)}</span>
                  {row.term}
                </dt>
                <dd className="mt-1.5 text-soft">{row.reading}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>
    </Page>
  );
}
