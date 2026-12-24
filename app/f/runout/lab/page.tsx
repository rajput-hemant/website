import type { Metadata } from "next";
import Link from "next/link";
import { posters } from "@/flavors/runout/components/lab/experiments";
import { Lathe } from "@/flavors/runout/components/lathe/lathe";
import { Page } from "@/flavors/runout/components/site/page";
import { takeName as take } from "@/flavors/runout/lib/lathe";

import { labExperiments } from "@/content/lab";
import { sitePage } from "@/content/site";
import { labStatusLabels } from "@/lib/data/labels";
import { pageMetadata } from "@/lib/metadata";

const page = sitePage("/lab");

export function generateMetadata(): Promise<Metadata> {
  return pageMetadata(page);
}

/**
 * Outtakes, as test pressings: the cutting room first, a lathe that cuts
 * each take into a lacquer (its tags as the bands), then each experiment
 * as a white-label record with its take number written on the label,
 * beside a still of the take and its sheet. The index shows stills only;
 * each take runs on its own page.
 */
export default function LabPage() {
  return (
    <Page>
      <div className="mx-auto w-full max-w-[96rem] px-gutter pt-[clamp(1.5rem,1rem+2vw,3rem)]">
        <div className="cutting-room">
          <header className="pressings-head">
            <p className="mono">
              <span className="text-ink">Test pressings</span> ·{" "}
              {labExperiments.length}{" "}
              {labExperiments.length === 1 ? "take" : "takes"}
            </p>
            <h1 className="text-title">Outtakes</h1>
            <p className="max-w-[40ch] text-soft">{page.description}</p>
          </header>
          <Lathe experiments={labExperiments} />
        </div>

        <ol className="pressings">
          {labExperiments.map((experiment, i) => {
            const Poster = posters[experiment.slug];
            return (
              <li key={experiment.slug} className="pressing">
                <Link
                  href={`/lab/${experiment.slug}`}
                  className="pressing-link"
                >
                  <span aria-hidden className="white-label">
                    <span className="white-label-paper">
                      <span className="white-label-stamp">Test pressing</span>
                      <span className="white-label-hand">{take(i)}</span>
                      <span className="white-label-hand">
                        {experiment.title}
                      </span>
                    </span>
                  </span>
                  <span className="pressing-still">
                    <Poster />
                  </span>
                  <span className="pressing-sheet">
                    <span className="mono">
                      <span className="text-ink">{take(i)}</span> ·{" "}
                      {experiment.year} · {labStatusLabels[experiment.status]}
                    </span>
                    <span className="pressing-title">{experiment.title}</span>
                    <span className="text-soft">{experiment.description}</span>
                    <span className="mono">{experiment.tags.join(" / ")}</span>
                    <span className="pressing-play mono">
                      Play the take <span aria-hidden>→</span>
                    </span>
                  </span>
                </Link>
              </li>
            );
          })}
        </ol>
      </div>
    </Page>
  );
}
