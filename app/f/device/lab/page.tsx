import type { Metadata } from "next";
import Link from "next/link";
import { posters } from "@/flavors/device/components/lab/experiments";
import { LogicBench } from "@/flavors/device/components/lab/logic-bench";
import { Page } from "@/flavors/device/components/site/page";
import { benchFrames, slotsFor } from "@/flavors/device/lib/bench";
import { pad2 } from "@/flavors/device/lib/product";

import { labExperiments } from "@/content/lab";
import { sitePage } from "@/content/site";
import { labStatusLabels } from "@/lib/data/labels";
import { pageMetadata } from "@/lib/metadata";

const page = sitePage("/lab");

export function generateMetadata(): Promise<Metadata> {
  return pageMetadata(page);
}

/**
 * The prototype bench: the unit's logic board, drawn in the unit's own
 * three-quarter view, with each experiment a daughterboard standing in a
 * slot on its back edge, seated to power it (`LogicBench`); the seated
 * board's screen beside it carries its poster, description, tags and the
 * way in, so the bench is the index. On paper every experiment is listed
 * as an engineering board, tagged with its EVT number and a status LED.
 * Each runs on its own page; the index shows static posters only.
 */
export default function LabPage() {
  return (
    <Page>
      <div className="mx-auto max-w-[96rem] px-gutter pt-6 pb-section lg:pt-8">
        <section
          aria-labelledby="page-title"
          className="bench-mat rounded-[18px] p-4 sm:p-8"
        >
          <header className="grid gap-6 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end">
            <div>
              <p className="flex items-center gap-3 label">
                <span className="figure text-ink">03</span> Prototypes, on the
                bench
              </p>
              <h1
                id="page-title"
                className="mt-4 text-display leading-[0.9] tracking-[-0.05em] narrow"
              >
                {page.title}
              </h1>
              <p className="mt-4 max-w-[48ch] text-soft">{page.description}</p>
            </div>
            <p className="grid justify-items-start gap-1 sm:justify-items-end">
              <span className="label">Boards on the bench</span>
              <span className="figure text-[3.5rem] leading-[0.8] tracking-[-0.05em]">
                {pad2(labExperiments.length)}
              </span>
            </p>
          </header>
          <LogicBench
            boards={labExperiments.map((experiment) => {
              const Poster = posters[experiment.slug];
              return {
                slug: experiment.slug,
                title: experiment.title,
                description: experiment.description,
                status: labStatusLabels[experiment.status],
                live: experiment.status === "live",
                year: experiment.year,
                tags: experiment.tags,
                poster: <Poster />,
              };
            })}
            frames={benchFrames(labExperiments.map((e) => e.title))}
            slots={slotsFor(labExperiments.length)}
          />
          {/* On paper, where the bench is not printed: every board, listed. */}
          <ul className="mt-10 hidden gap-6 print:grid print:grid-cols-2">
            {labExperiments.map((experiment, i) => {
              const Poster = posters[experiment.slug];
              const live = experiment.status === "live";
              return (
                <li key={experiment.slug}>
                  <Link
                    href={`/lab/${experiment.slug}`}
                    className="group block rounded-[14px] bg-ground p-2 shadow-unit transition-transform duration-(--duration-ui) fine:hover:-translate-y-0.5"
                  >
                    <span className="flex items-center justify-between px-2 pt-1 pb-2.5 label">
                      <span className="flex items-center gap-2">
                        <span
                          aria-hidden
                          className="led"
                          data-on={live ? "" : undefined}
                        />
                        {labStatusLabels[experiment.status]}
                      </span>
                      <span className="rounded-[3px] bg-ink px-1.5 py-0.5 figure text-ground">
                        EVT-{pad2(i + 1)}
                      </span>
                    </span>
                    <span className="block aspect-video overflow-hidden rounded-[8px] ring-signal transition-shadow duration-(--duration-ui) fine:group-hover:ring-2">
                      <Poster />
                    </span>
                    <span className="block px-2 pt-4 pb-2">
                      <span className="flex items-baseline justify-between gap-3">
                        <span className="text-h3 underline decoration-transparent underline-offset-[0.2em] fine:group-hover:decoration-signal">
                          {experiment.title}
                        </span>
                        <span className="figure text-label text-faint">
                          {experiment.year}
                        </span>
                      </span>
                      <span className="mt-1.5 block text-sm text-soft">
                        {experiment.description}
                      </span>
                      <span className="mt-3 flex flex-wrap gap-1.5">
                        {experiment.tags.map((tag) => (
                          <span
                            key={tag}
                            className="rounded-[3px] border border-line-strong px-1.5 py-0.5 font-mono text-[0.6875rem] text-soft"
                          >
                            {tag}
                          </span>
                        ))}
                      </span>
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
      </div>
    </Page>
  );
}
