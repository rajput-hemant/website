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
      <Container className="mt-section">
        <SceneView
          id="turntable"
          poster={<TurntablePoster />}
          className="mx-auto mb-8 h-28 w-full max-w-sm cursor-grab touch-pan-y active:cursor-grabbing"
        />
        <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {labExperiments.map((experiment, i) => (
            <li key={experiment.slug}>
              <Link
                href={`/lab/${experiment.slug}`}
                data-tilt
                data-scene-item={`study:${experiment.slug}`}
                data-scene-label={`${experiment.title}|Experiment ${i + 1}|${experiment.year}`}
                className="group block"
              >
                <div className="tilt rounded-lg bg-surface p-3 shadow-[inset_0_0_0_1.5px_var(--color-rule)] transition-shadow duration-(--duration-ui) fine:hover:shadow-[inset_0_0_0_2px_var(--color-ink)]">
                  <div className="aspect-video overflow-hidden rounded-md">
                    <ExperimentPoster slug={experiment.slug} />
                  </div>
                  <div className="flex items-center justify-between gap-3 px-1 pt-4">
                    <span className="font-mono text-mono-xs font-bold tracking-[0.08em] text-ink-soft uppercase">
                      Experiment {pad2(i + 1)} · {experiment.year}
                    </span>
                    <Tag className="text-xs">
                      {labStatusLabels[experiment.status]}
                    </Tag>
                  </div>
                  <h2 className="px-1 pt-2 text-h3 font-extrabold tracking-[-0.015em]">
                    {experiment.title}
                  </h2>
                  <p className="px-1 pt-1.5 pb-2 text-sm text-ink-soft">
                    {labDescription(experiment)}
                  </p>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      </Container>
    </Page>
  );
}
