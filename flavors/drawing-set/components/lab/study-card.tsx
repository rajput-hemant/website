import Link from "next/link";
import { SceneGlyph } from "@/flavors/drawing-set/components/site/scene-glyph";
import { sheetFor } from "@/flavors/drawing-set/content";
import { cn } from "@/flavors/drawing-set/lib/utils";

import type { LabExperiment, LabSlug } from "@/content/lab";

import { ExperimentPoster } from "./poster";

const labSheet = sheetFor("/lab")?.sheet ?? "03";

/** One study sheet on the /lab index: a title strip, the poster and a caption. */
export function StudyCard({
  experiment,
  n,
  glyph,
  wide = false,
}: {
  experiment: LabExperiment & { slug: LabSlug };
  /** Study number, e.g. "01". */
  n: string;
  /** Draws the study's solid in the card head (L2), in this glyph view slot. */
  glyph?: "a" | "b" | "c" | undefined;
  /** A study alone on the sheet: viewport and title side by side from 1024px. */
  wide?: boolean;
}) {
  return (
    <Link
      href={`/lab/${experiment.slug}`}
      data-tilt
      data-glyph-host
      data-cursor="Open"
      data-scene-item={`study:${experiment.slug}`}
      data-scene-label={experiment.title}
      className={cn(
        "press group relative block h-full p-5 sm:p-6",
        wide &&
          "lg:grid lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:content-start lg:gap-x-12 lg:p-10"
      )}
    >
      {/* The detail itself, in a viewport on the sheet. */}
      <div
        className={cn(
          "tilt relative overflow-hidden border border-line bg-sheet-deep transition-colors duration-(--duration-ui) ease-enter fine:group-hover:border-accent/60",
          wide && "lg:row-span-2"
        )}
      >
        <span
          aria-hidden
          className="tilt-glare pointer-events-none absolute inset-0 z-10"
        />
        <div className="aspect-[4/3] overflow-hidden">
          <ExperimentPoster slug={experiment.slug} />
        </div>
        {glyph ? (
          <SceneGlyph
            kind="solid"
            slot={glyph}
            data={{ "data-study": Number(n) - 1 }}
            className="absolute top-2 right-2 size-12"
          />
        ) : null}
      </div>
      {/* The detail title, as drawn under any detail: a bubble with its number over the sheet it is on, a rule, the title and the scale. */}
      <div
        className={cn(
          "mt-5 grid grid-cols-[3.25rem_minmax(0,1fr)] items-center gap-x-4",
          wide && "lg:mt-0 lg:self-start"
        )}
      >
        <span
          aria-hidden
          className="grid size-13 grid-rows-2 place-items-center rounded-full border border-ink font-mono text-[0.6875rem] leading-none text-ink tabular-nums"
        >
          <span className="self-end pb-0.5 group-hover:text-accent">
            {Number(n)}
          </span>
          <span className="w-full self-start border-t border-ink pt-1 text-center text-ink-faint">
            {labSheet}
          </span>
        </span>
        <div className="min-w-0">
          <h2 className="border-b border-ink pb-1 font-display text-[1.5rem] leading-none text-ink uppercase [font-stretch:66%] group-hover:text-accent">
            <span className="sr-only">Detail {n}: </span>
            {experiment.title}
          </h2>
          <p className="mt-1.5 flex flex-wrap gap-x-3 font-mono text-[0.625rem] tracking-[0.1em] text-ink-faint uppercase">
            <span>Scale NTS</span>
            <span>{experiment.year}</span>
            <span>{experiment.status}</span>
          </p>
        </div>
      </div>
      <p
        className={cn(
          "mt-3 text-sm text-ink-soft sm:pl-[4.25rem]",
          wide && "lg:col-start-2 lg:-mt-0 lg:text-base"
        )}
      >
        {experiment.description}
      </p>
      {wide ? (
        <dl className="mt-8 hidden border-t border-line font-mono text-mono-xs tracking-[0.06em] lg:col-start-2 lg:grid">
          <div className="grid grid-cols-[7rem_minmax(0,1fr)] gap-x-4 border-b border-line py-3">
            <dt className="text-ink-faint uppercase">Materials</dt>
            <dd className="text-ink">{experiment.tags.join(" · ")}</dd>
          </div>
          <div className="grid grid-cols-[7rem_minmax(0,1fr)] gap-x-4 border-b border-line py-3">
            <dt className="text-ink-faint uppercase">Operation</dt>
            <dd className="font-sans text-sm tracking-normal text-ink-soft">
              {experiment.hint}
            </dd>
          </div>
          <div className="grid grid-cols-[7rem_minmax(0,1fr)] gap-x-4 py-3">
            <dt className="text-ink-faint uppercase">Open</dt>
            <dd className="text-accent">
              Detail {n} at full size <span aria-hidden>→</span>
            </dd>
          </div>
        </dl>
      ) : null}
    </Link>
  );
}
