"use client";

import * as React from "react";
import { SoundKey } from "@/flavors/ringdown/components/sound/sound-key";
import { strikeGroup } from "@/flavors/ringdown/lib/harmonograph/cabinet";
import { hear } from "@/flavors/ringdown/lib/sound/ring";
import { cn, cssVars } from "@/flavors/ringdown/lib/utils";

export type RackFork = {
  id: string;
  title: string;
  count: number;
  /** The tines' length, 0.42 to 1. */
  tine: number;
  reference: boolean;
  /** "5 : 3". */
  ratio: string;
  /** The same ratio as numbers, the reference's pitch to this fork's: what is heard. */
  pitch: readonly [number, number];
  /** "5 : 3, two octaves down". */
  interval: string;
  /** The figure the pair draws, in plate units. */
  d: string;
};

/** The fork drawn: a stem, the bend, and two tines rising `tine` of the way up. */
function ForkDrawing({ tine }: { tine: number }) {
  const base = 92;
  const top = base - 8 - tine * 76;
  return (
    <svg viewBox="0 0 40 128" focusable="false" className="rd-fork-drawing">
      <path
        className="rd-fork-steel"
        d={`M18 ${base + 2}h4v30a2 2 0 0 1-4 0z`}
      />
      <path
        className="rd-fork-steel"
        d={`M9 ${base - 8}a11 11 0 0 0 22 0h-4a7 7 0 0 1-14 0z`}
      />
      <g className="rd-fork-tine rd-fork-tine-l">
        <path
          className="rd-fork-steel"
          d={`M9 ${top}h4v${base - 8 - top}h-4z`}
        />
      </g>
      <g className="rd-fork-tine rd-fork-tine-r">
        <path
          className="rd-fork-steel"
          d={`M27 ${top}h4v${base - 8 - top}h-4z`}
        />
      </g>
    </svg>
  );
}

/**
 * The rack of tuning forks, one for each group of skills, after
 * Lissajous: each fork struck rings against the reference (the fork of the
 * smallest group), and the card draws the figure the pair makes, dying as
 * the forks do. A fork is a button: a click, a tap, Enter or Space strikes
 * it. The tines shiver and the figure inks itself as CSS animations that
 * end, so nothing runs at rest; with motion off the figure stands whole.
 */
export function ForkRack({ forks }: { forks: readonly RackFork[] }) {
  // The card opens on the first fork's figure, whole; a strike redraws it.
  const [shown, setShown] = React.useState(0);
  const [strikes, setStrikes] = React.useState(0);
  const reference = forks.find((f) => f.reference);
  const current = forks[shown];
  if (!current || !reference) return null;
  const against = current.reference
    ? "the reference, in unison with itself"
    : `against ${reference.title}`;
  return (
    <figure className="rd-forks" aria-labelledby="forks-caption">
      <div
        className="rd-forks-rack"
        role="group"
        aria-label="Tuning forks, one for each group of skills"
      >
        {forks.map((f, i) => (
          <button
            key={f.id}
            type="button"
            className="rd-fork"
            aria-pressed={i === shown}
            aria-label={`Strike the ${f.title} fork, ${f.count} ${f.count === 1 ? "skill" : "skills"}${f.reference ? ", the reference" : ""}`}
            data-voice="instrument"
            data-ringing={i === shown && strikes > 0 ? "" : undefined}
            onClick={() => {
              setShown(i);
              setStrikes((s) => s + 1);
              // With sound on, the pair is heard: this fork and the reference.
              hear((m) => m.strikeFork(f.pitch, f.reference));
              // The About pendulum hangs at this group on the next visit.
              strikeGroup(f.id);
            }}
          >
            <span
              key={i === shown ? strikes : 0}
              className="rd-fork-body"
              style={cssVars({ "--tine": f.tine.toFixed(3) })}
            >
              <ForkDrawing tine={f.tine} />
            </span>
            <span className="rd-fork-name">{f.title}</span>
            <span className="rd-fork-count figures">
              {f.count}
              {f.reference ? " · ref." : ""}
            </span>
          </button>
        ))}
      </div>
      <div className="rd-forks-card">
        <span className="rd-sheet relative block aspect-square">
          <svg
            viewBox="-116 -116 232 232"
            focusable="false"
            aria-hidden
            className="absolute inset-[8%] block size-[84%]"
          >
            <path
              key={`${shown}:${strikes}`}
              d={current.d}
              pathLength={1}
              className={cn("rd-fork-ink", strikes > 0 && "rd-fork-ink-new")}
            />
          </svg>
          <span className="rd-plate-number figures">{current.ratio}</span>
        </span>
      </div>
      <figcaption id="forks-caption" className="rd-forks-caption">
        <span className="label">Fig. 9. The forks, after Lissajous</span>
        <SoundKey />
        <span className="rd-forks-read" aria-live="polite">
          <em>{current.title}</em> {against}:{" "}
          <span className="figures">{current.interval}</span>
        </span>
        <span className="text-sm text-soft">
          Each fork is as long as its group is large, and a longer fork rings
          lower. Strike one to draw the figure it makes with the reference, the
          fork of the smallest group.
        </span>
      </figcaption>
    </figure>
  );
}
