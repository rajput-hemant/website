import type { Metadata } from "next";
import Link from "next/link";
import { posters } from "@/flavors/kiln/components/lab/experiments";
import { GlazeBuckets } from "@/flavors/kiln/components/lab/glaze-buckets";
import { Page } from "@/flavors/kiln/components/site/page";
import { labBuckets } from "@/flavors/kiln/lib/buckets";
import { pad2 } from "@/flavors/kiln/lib/catalogue";

import { labExperiments } from "@/content/lab";
import { sitePage } from "@/content/site";
import { labStatusLabels } from "@/lib/data/labels";
import { pageMetadata } from "@/lib/metadata";

const page = sitePage("/lab");
const buckets = labBuckets(labExperiments);

export function generateMetadata(): Promise<Metadata> {
  return pageMetadata(page);
}

/**
 * The test tile board: experiments hung on a pegboard by their firing
 * holes, each a still poster with its tag tied on; the live piece runs
 * only on its own page. Above them the glaze buckets, one for every tag
 * the tiles carry: dip the board in one and the tiles that carry it take
 * the glaze.
 */
export default function LabPage() {
  return (
    <Page>
      <div className="mx-auto grid w-full max-w-[96rem] gap-x-12 gap-y-6 px-gutter pt-[clamp(1.5rem,0.8rem+2vw,3rem)] lg:grid-cols-[minmax(0,1fr)_22rem] lg:items-end">
        <div>
          <p className="label">
            Kiln Book <span aria-hidden>·</span> the lab, tiles on the board
          </p>
          <h1 className="mt-3 -ml-[0.04em] text-title">
            Test <em>tiles</em>
          </h1>
        </div>
        <p className="text-soft">
          {page.description} {labExperiments.length}{" "}
          {labExperiments.length === 1 ? "tile hangs" : "tiles hang"} on the
          board.
        </p>
      </div>
      <div className="mx-auto mt-10 w-full max-w-[96rem] px-gutter">
        <GlazeBuckets buckets={buckets} board={labExperiments.length} />
      </div>
      <div className="mx-auto mt-8 w-full max-w-[96rem] px-gutter">
        <ul className="pegboard">
          {labExperiments.map((experiment, i) => {
            const Poster = posters[experiment.slug];
            return (
              <li
                key={experiment.slug}
                data-lab-tile={experiment.slug}
                className="hung"
              >
                <span aria-hidden className="peg" />
                <Link
                  href={`/lab/${experiment.slug}`}
                  className="group grid gap-0 md:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]"
                >
                  <span className="tile-face relative block aspect-video overflow-hidden rounded-t-sm md:rounded-l-sm md:rounded-tr-none">
                    <Poster />
                    <span aria-hidden className="tile-dip" />
                  </span>
                  <span className="tag-card">
                    <span className="flex justify-between gap-3">
                      <span className="label">
                        Tile {pad2(i + 1)} <span aria-hidden>·</span>{" "}
                        {experiment.year}
                      </span>
                      <span className="label">
                        {labStatusLabels[experiment.status]}
                      </span>
                    </span>
                    <span className="mt-4 block font-display text-[clamp(1.875rem,1.4rem+1.4vw,2.75rem)] leading-tight font-semibold underline decoration-transparent underline-offset-[0.2em] fine:group-hover:decoration-accent">
                      {experiment.title}
                    </span>
                    <span className="mt-2 block text-soft">
                      {experiment.description}
                    </span>
                    <span className="hand mt-4 block text-[1.125rem] text-soft">
                      {experiment.tags.join(", ")}
                    </span>
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </div>
    </Page>
  );
}
