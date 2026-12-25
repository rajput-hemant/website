import type { Metadata } from "next";
import Link from "next/link";
import { posters } from "@/flavors/ebru/components/lab/experiments";
import { PatternBook } from "@/flavors/ebru/components/lab/pattern-book";
import { Page } from "@/flavors/ebru/components/site/page";
import { collection, pad2 } from "@/flavors/ebru/lib/collection";

import { labExperiments } from "@/content/lab";
import { sitePage } from "@/content/site";
import { getProjects } from "@/lib/data";
import { labStatusLabels } from "@/lib/data/labels";
import { pageMetadata } from "@/lib/metadata";

const page = sitePage("/lab");

export function generateMetadata(): Promise<Metadata> {
  return pageMetadata(page);
}

/** The trial board keeps at least this many trays, the rest skimmed and waiting. */
const TRAYS = 3;

/**
 * The lab as the trial board: a marbler tries a new size or a new comb in
 * a small tray before a real sheet. Each experiment is a trial in its own
 * tray, numbered on a tab, opening on its own page; trays not yet used
 * stand skimmed and empty. Under the board lies the pattern book, a leaf
 * for every pattern the samples were pulled in, to turn by hand.
 */
export default async function LabPage() {
  const { plates } = collection(await getProjects());
  const empty = Math.max(0, TRAYS - labExperiments.length);
  return (
    <Page>
      <div className="eb-figure pt-[clamp(1.5rem,0.5rem+3vw,3.5rem)]">
        <header className="grid gap-x-12 gap-y-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:items-end">
          <div>
            <p className="label">Trials</p>
            <h1 className="mt-4 text-title">{page.title}</h1>
          </div>
          <p className="max-w-[44ch] text-soft">
            {page.description} The board shows them still.
          </p>
        </header>
        <ul aria-label="Trials" className="eb-trials mt-12">
          {labExperiments.map((experiment, i) => {
            const Poster = posters[experiment.slug];
            return (
              <li key={experiment.slug} className="eb-trial">
                <Link href={`/lab/${experiment.slug}`} className="group block">
                  <span className="eb-trial-tab">
                    Trial {pad2(i + 1)} · {experiment.year}
                  </span>
                  <span className="eb-trial-tray">
                    <span className="eb-trial-poster">
                      <Poster />
                    </span>
                  </span>
                  <span className="mt-4 flex items-baseline justify-between gap-3">
                    <span className="text-h3 underline decoration-transparent underline-offset-[0.2em] fine:group-hover:decoration-accent">
                      {experiment.title}
                    </span>
                    <span className="label">
                      {labStatusLabels[experiment.status]}
                    </span>
                  </span>
                  <span className="mt-1.5 block text-sm text-soft">
                    {experiment.description}
                  </span>
                </Link>
              </li>
            );
          })}
          {Array.from({ length: empty }, (_, i) => (
            <li
              key={`empty-${i}`}
              aria-hidden
              data-print="hide"
              className="eb-trial eb-trial-empty"
            >
              <span className="eb-trial-tab">
                Trial {pad2(labExperiments.length + i + 1)}
              </span>
              <span className="eb-trial-tray">
                <span className="eb-trial-clean">Size skimmed, waiting</span>
              </span>
            </li>
          ))}
        </ul>
        <PatternBook plates={plates} />
      </div>
    </Page>
  );
}
