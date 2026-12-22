import Link from "next/link";
import { Led } from "@/flavors/surface/components/ui/primitives";
import { pad2, Seg } from "@/flavors/surface/components/ui/seg";

import type { LabExperiment } from "@/content/lab";
import { labStatusLabels } from "@/lib/data/labels";

import { ExperimentPoster } from "./poster";

/**
 * One study as a 2U effects unit in the rack: rack ears with their screws,
 * the unit number and status lamp, the study's own poster on its screen,
 * the name and description, the spec as engraved legends, and the Engage
 * key that opens it (its link covers the faceplate).
 */
export function RackUnit({
  experiment,
  number,
  detent,
}: {
  experiment: LabExperiment;
  number: number;
  detent: number;
}) {
  return (
    <article data-knob-item={detent} className="rack-unit group">
      <span aria-hidden className="rack-ear" />
      <div className="rack-face">
        <div className="flex items-center gap-3 sm:flex-col sm:items-start">
          <span className="glass px-2 py-1.5">
            <Seg
              value={pad2(number)}
              label={`Study ${pad2(number)}`}
              className="h-6"
            />
          </span>
          <p className="legend inline-flex items-center gap-2 text-[0.6875rem]">
            <Led
              on={experiment.status !== "archived"}
              pulse={experiment.status === "in-progress"}
            />
            {labStatusLabels[experiment.status]}
          </p>
        </div>
        <div className="glass aspect-video overflow-hidden p-1">
          <ExperimentPoster slug={experiment.slug} className="rounded-[3px]" />
        </div>
        <div className="grid min-w-0 content-start gap-2">
          <h2 className="text-h3 tracking-[-0.012em]">{experiment.title}</h2>
          <p className="text-base leading-[1.45] text-ink-2">
            {experiment.description}
          </p>
          <dl className="mt-1 flex flex-wrap gap-x-5 gap-y-1 text-sm font-medium">
            <div className="flex items-baseline gap-2">
              <dt className="legend text-[0.6875rem]">Year</dt>
              <dd>{experiment.year}</dd>
            </div>
            <div className="flex items-baseline gap-2">
              <dt className="legend text-[0.6875rem]">Spec</dt>
              <dd>{experiment.tags.join(", ")}</dd>
            </div>
          </dl>
        </div>
        <Link
          href={`/lab/${experiment.slug}`}
          data-lamp-host
          className="key key-sm self-center justify-self-start after:absolute after:inset-0 after:content-[''] sm:justify-self-end"
        >
          <Led />
          Engage {experiment.title}
        </Link>
      </div>
      <span aria-hidden className="rack-ear" />
    </article>
  );
}

/** A blank 1U panel with vent slots, so the rack reads as a rack. */
export function BlankPanel() {
  return (
    <div aria-hidden className="rack-unit rack-blank">
      <span className="rack-ear" />
      <span className="rack-vents" />
      <span className="rack-ear" />
    </div>
  );
}
