import type { Metadata } from "next";
import Link from "next/link";
import { ExperimentPoster } from "@/flavors/timetable/components/lab/poster";
import { Canopy } from "@/flavors/timetable/components/site/furniture";
import { Page } from "@/flavors/timetable/components/site/page";
import { SceneView } from "@/flavors/timetable/components/site/scene-view";
import { TurntablePoster } from "@/flavors/timetable/components/site/view-posters";
import { Container, Tag } from "@/flavors/timetable/components/ui";
import { labDescription } from "@/flavors/timetable/content";

import { labExperiments } from "@/content/lab";
import { sitePage } from "@/content/site";
import { labStatusLabels } from "@/lib/data/labels";
import { pageMetadata } from "@/lib/metadata";
import { pad2 } from "@/lib/pad2";

const page = sitePage("/lab");

export function generateMetadata(): Promise<Metadata> {
  return pageMetadata({
    title: page.title,
    description: page.description,
    path: page.path,
  });
}

/**
 * Experimental services: each experiment runs on its own page. The index
 * shows each one's static poster, so it never loads three.js for a preview.
 */
export default function LabPage() {
  return (
    <Page>
      <Canopy
        platform="3"
        kicker="Experimental services"
        title={page.title}
        lede={page.description}
        meta={[{ label: "Running", value: String(labExperiments.length) }]}
        scene="lab"
      />
      <Container className="mt-[clamp(2.5rem,1.5rem+2.5vw,3.5rem)]">
        <div className="flex items-end gap-4">
          <SceneView
            id="turntable"
            poster={<TurntablePoster />}
            className="h-28 w-44 flex-none cursor-grab touch-pan-y active:cursor-grabbing"
          />
          <p className="pb-3 font-mono text-mono-xs font-semibold tracking-[0.1em] text-ink-soft uppercase">
            The yard · {labExperiments.length}{" "}
            {labExperiments.length === 1 ? "siding" : "sidings"} · drag the
            turntable
          </p>
        </div>
        {/* The sidings: the yard's main line runs down the left, and each
            experiment stands on a siding that turns off it and ends at a
            buffer stop. */}
        <ol className="relative mt-2">
          {labExperiments.map((experiment, i) => (
            <li
              key={experiment.slug}
              className="relative grid grid-cols-[3rem_minmax(0,1fr)] py-4 sm:grid-cols-[5rem_minmax(0,1fr)_1.5rem]"
            >
              <span
                aria-hidden
                className="absolute top-0 left-[1.125rem] w-1.5 bg-rule-strong [li:first-child>&]:-top-8 [li:last-child>&]:bottom-1/2 [li:not(:last-child)>&]:bottom-0"
              />
              <svg
                aria-hidden
                viewBox="0 0 80 100"
                preserveAspectRatio="none"
                className="absolute top-0 left-[1.3125rem] h-1/2 w-[calc(3rem-1.3125rem)] overflow-visible sm:w-[calc(5rem-1.3125rem)]"
              >
                <path
                  d="M0 0 C 0 70, 30 100, 80 100"
                  className="fill-none stroke-rule-strong"
                  strokeWidth="6"
                  vectorEffect="non-scaling-stroke"
                />
              </svg>
              <Link
                href={`/lab/${experiment.slug}`}
                data-tilt
                data-scene-item={`study:${experiment.slug}`}
                data-scene-label={`${experiment.title}|Siding ${String.fromCharCode(65 + (i % 26))}|${experiment.year}`}
                className="group relative col-start-2 block"
              >
                {/* Sleepers under the wagon. */}
                <span
                  aria-hidden
                  className="absolute inset-x-0 top-1/2 -z-10 h-5 -translate-y-1/2 bg-[repeating-linear-gradient(90deg,var(--color-rule)_0_6px,transparent_6px_22px)]"
                />
                <div className="tilt grid gap-4 rounded-lg bg-surface p-3 shadow-[inset_0_0_0_1.5px_var(--color-rule)] transition-shadow duration-(--duration-ui) sm:grid-cols-[14rem_minmax(0,1fr)] fine:hover:shadow-[inset_0_0_0_2px_var(--color-ink)]">
                  <div className="aspect-video overflow-hidden rounded-md">
                    <ExperimentPoster slug={experiment.slug} />
                  </div>
                  <div className="min-w-0 self-center">
                    <div className="flex flex-wrap items-center justify-between gap-3 px-1">
                      <span className="font-mono text-mono-xs font-bold tracking-[0.08em] text-ink-soft uppercase">
                        Siding {String.fromCharCode(65 + (i % 26))} · Experiment{" "}
                        {pad2(i + 1)} · {experiment.year}
                      </span>
                      <Tag className="text-xs">
                        {labStatusLabels[experiment.status]}
                      </Tag>
                    </div>
                    <h2 className="px-1 pt-2 text-h3 font-extrabold tracking-[-0.015em] fine:group-hover:underline">
                      {experiment.title}
                    </h2>
                    <p className="px-1 pt-1.5 pb-2 text-sm text-ink-soft">
                      {labDescription(experiment)}
                    </p>
                  </div>
                </div>
              </Link>
              {/* The buffer stop at the siding's end. */}
              <span
                aria-hidden
                className="col-start-3 my-auto ml-2 h-12 w-2.5 rounded-[2px] bg-signal shadow-[inset_0_0_0_2px_var(--color-ink)] max-sm:hidden"
              />
            </li>
          ))}
        </ol>
      </Container>
    </Page>
  );
}
