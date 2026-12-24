import type { Metadata } from "next";
import Link from "next/link";
import { ChladniPlate } from "@/flavors/ringdown/components/lab/chladni-plate";
import { posters } from "@/flavors/ringdown/components/lab/experiments";
import { Page } from "@/flavors/ringdown/components/site/page";
import {
  modeText,
  notchesFor,
} from "@/flavors/ringdown/lib/harmonograph/chladni";
import { roman } from "@/flavors/ringdown/lib/harmonograph/figure";

import { labExperiments } from "@/content/lab";
import { sitePage } from "@/content/site";
import { labStatusLabels } from "@/lib/data/labels";
import { pageMetadata } from "@/lib/metadata";

const page = sitePage("/lab");

export function generateMetadata(): Promise<Metadata> {
  return pageMetadata(page);
}

/**
 * Experiments, as the instrument maker's notebook keeps them: each a
 * numbered entry with its apparatus, method and result beside a still of
 * the work. The studies run on their own pages; here, stills only. Beside
 * the head, the Chladni plate: a notch on its rim for every piece of
 * apparatus the experiments name, each ringing the plate in its own mode.
 */
export default function LabPage() {
  const notches = notchesFor(labExperiments).map((n) => ({
    name: n.name,
    mode: n.mode,
    at: n.at,
    modeText: modeText(n.mode),
    usedText: n.used
      .map((k) => {
        const e = labExperiments[k - 1];
        return e ? `Expt. ${roman(k)}, ${e.title}` : `Expt. ${roman(k)}`;
      })
      .join("; "),
  }));
  return (
    <Page>
      <div className="rd-lab">
        <div className="rd-lab-top">
          <header className="rd-lab-head">
            <p className="label">Part IV · Experiments · The notebook</p>
            <h1 className="rd-lab-title">{page.title}</h1>
            <p className="rd-lab-lede">{page.description}</p>
          </header>
          {notches.length > 0 ? (
            <section aria-label="The Chladni plate" className="rd-lab-plate">
              <ChladniPlate notches={notches} />
            </section>
          ) : null}
        </div>
        <ol className="rd-notebook">
          {labExperiments.map((experiment, i) => {
            const Poster = posters[experiment.slug];
            return (
              <li key={experiment.slug} className="rd-entry">
                <Link
                  href={`/lab/${experiment.slug}`}
                  className="rd-entry-link group"
                >
                  <span className="rd-entry-still">
                    <span className="block aspect-video overflow-hidden">
                      <Poster />
                    </span>
                  </span>
                  <span className="rd-entry-text">
                    <span className="label">
                      Expt. {roman(i + 1)} · {experiment.year}
                    </span>
                    <span className="rd-entry-title">{experiment.title}</span>
                    <span className="rd-entry-method">
                      {experiment.description}
                    </span>
                  </span>
                </Link>
                <dl className="rd-entry-facts">
                  <div>
                    <dt className="label">Apparatus</dt>
                    <dd>{experiment.tags.join(", ")}</dd>
                  </div>
                  <div>
                    <dt className="label">Result</dt>
                    <dd>{labStatusLabels[experiment.status]}</dd>
                  </div>
                </dl>
              </li>
            );
          })}
        </ol>
      </div>
    </Page>
  );
}
