"use client";

import Link from "next/link";
import { useUnit } from "@/flavors/device/components/unit/unit-provider";
import {
  pad2,
  productionStates,
  programLabel,
} from "@/flavors/device/lib/product";
import { cn } from "@/flavors/device/lib/utils";

/**
 * The slim readout beside the unit: what its display shows, in words. The
 * program's number, name and tagline, its year, state and stack, and the
 * key that opens it. Server rendered at the first program, so it is the
 * page's text before the scene or any script.
 */
export function Readout({ className }: { className?: string }) {
  const selected = useUnit((s) => s.selected);
  const programs = useUnit((s) => s.programs);
  const program = programs[selected];
  if (!program) return null;
  const state = productionStates[program.status];
  return (
    <div className={cn("grid content-start gap-5", className)}>
      <p className="flex items-baseline gap-3">
        <span className="figure text-[clamp(3.5rem,2rem+4vw,5.5rem)] leading-[0.8] tracking-[-0.06em]">
          {pad2(selected + 1)}
        </span>
        <span className="label">
          of {pad2(programs.length)}
          {program.featured ? (
            <span className="block text-signal-ink">On a preset</span>
          ) : null}
        </span>
      </p>
      <div>
        <p className="text-h3 leading-tight font-medium">{program.name}</p>
        <p className="mt-2 max-w-[34ch] text-soft">{program.tagline}</p>
      </div>
      <dl className="grid grid-cols-3 border-y border-line py-3">
        <div className="grid gap-1">
          <dt className="label">Year</dt>
          <dd className="figure">{program.year ?? "n/a"}</dd>
        </div>
        <div className="grid gap-1">
          <dt className="label">Stack</dt>
          <dd className="figure">{pad2(program.stack)}</dd>
        </div>
        <div className="grid gap-1">
          <dt className="label">State</dt>
          <dd className="flex items-center gap-1.5 text-sm">
            <span
              aria-hidden
              className="led"
              data-on={program.status === "active" ? "" : undefined}
            />
            {state.word}
          </dd>
        </div>
      </dl>
      <Link
        href={`/projects/${program.slug}`}
        data-voice="beep"
        className="inline-flex h-12 w-fit items-center gap-2.5 rounded-full bg-signal pr-5 pl-4 font-mono text-label-lg tracking-[0.06em] text-on-signal uppercase shadow-[inset_0_-2px_0_rgb(0_0_0/0.18)] transition-[filter] duration-(--duration-ui) fine:hover:brightness-105"
      >
        <svg
          aria-hidden
          viewBox="0 0 12 12"
          className="size-3 fill-none stroke-current stroke-[1.6]"
        >
          <path d="M10 2v4.5H2.5M5 4 2.5 6.5 5 9" />
        </svg>
        Open {programLabel(selected + 1)}
        <span className="sr-only">: {program.name}</span>
      </Link>
    </div>
  );
}

/**
 * On a phone the readout is under the controls, out of sight while a thumb
 * turns the dial: this caption on the stage says what is loaded as it
 * changes. Decorative, since the readout and the dial's own value carry the
 * same words; laid over the stage, so it moves nothing.
 */
export function StageReadout({ className }: { className?: string }) {
  const selected = useUnit((s) => s.selected);
  const programs = useUnit((s) => s.programs);
  const program = programs[selected];
  if (!program) return null;
  return (
    <p
      aria-hidden
      className={cn(
        "pointer-events-none absolute inset-x-3 bottom-3 z-[11] flex items-baseline gap-2.5",
        className
      )}
    >
      <span className="rounded-[4px] bg-ground/85 px-2 py-1 font-mono text-label tracking-[0.06em] text-signal-ink uppercase">
        {programLabel(selected + 1)}
      </span>
      <span className="min-w-0 truncate rounded-[4px] bg-ground/85 px-2 py-1 text-sm font-medium">
        {program.name}
      </span>
    </p>
  );
}
