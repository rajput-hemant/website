import type { Metadata } from "next";
import Link from "next/link";
import { posters } from "@/flavors/darkroom/components/lab/experiments";
import { Page } from "@/flavors/darkroom/components/site/page";
import { TitleRow } from "@/flavors/darkroom/components/site/title-row";
import { Container } from "@/flavors/darkroom/components/ui/container";
import { cssVars } from "@/flavors/darkroom/lib/utils";

import { labExperiments } from "@/content/lab";
import { sitePage } from "@/content/site";
import { labStatusLabels } from "@/lib/data/labels";
import { pageMetadata } from "@/lib/metadata";
import { pad2 } from "@/lib/pad2";

const page = sitePage("/lab");

export function generateMetadata(): Promise<Metadata> {
  return pageMetadata(page);
}

/** The six exposures of a test strip, in seconds under the enlarger. */
const STEPS = [2, 4, 8, 16, 32, 64];

/**
 * Test strips: each experiment printed full width as a strip of six
 * stepped exposures of its poster. Pointing at a step clears it to the
 * correct exposure. Each experiment runs on its own page; the index shows
 * static posters only.
 */
export default function LabPage() {
  return (
    <Page>
      <TitleRow
        frame="▸03"
        kicker="Test strips"
        title={page.title}
        lede={page.description}
        facts={[{ label: "On the easel", value: String(labExperiments.length) }]}
      />
      <Container className="mt-12">
        <ul className="grid gap-16">
          {labExperiments.map((experiment, i) => {
            const Poster = posters[experiment.slug];
            return (
              <li key={experiment.slug}>
                <Link
                  href={`/lab/${experiment.slug}`}
                  className="group grid gap-x-10 gap-y-5 lg:grid-cols-[minmax(0,8fr)_minmax(0,4fr)] lg:items-end"
                >
                  <div className="perfs px-2 py-6.5">
                    <div className="test-print relative aspect-[16/9] overflow-hidden sm:aspect-[21/9]">
                      <Poster />
                      <span aria-hidden className="absolute inset-0 flex">
                        {STEPS.map((seconds, step) => (
                          <span
                            key={seconds}
                            style={cssVars({
                              "--density": (step * 0.13).toFixed(2),
                            })}
                            className="exposure relative flex-1"
                          >
                            <span className="absolute bottom-2 left-2 rounded-[2px] bg-[#120605]/80 px-1 edge text-[0.6875rem] text-[#f3d6c2]">
                              {seconds}s
                            </span>
                          </span>
                        ))}
                      </span>
                    </div>
                  </div>
                  <div className="lg:pb-7">
                    <p className="flex flex-wrap justify-between gap-3 edge">
                      <span>
                        Strip {pad2(i + 1)} / {experiment.year}
                      </span>
                      <span>{labStatusLabels[experiment.status]}</span>
                    </p>
                    <h2 className="mt-3 text-h3 underline decoration-transparent underline-offset-[0.2em] fine:group-hover:decoration-grease">
                      {experiment.title}
                    </h2>
                    <p className="mt-3 text-soft">{experiment.description}</p>
                    <p className="mt-4 edge">
                      {experiment.tags.join(" / ")}
                    </p>
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>
      </Container>
    </Page>
  );
}
