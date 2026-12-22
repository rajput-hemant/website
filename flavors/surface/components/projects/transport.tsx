"use client";

import * as React from "react";
import { useInstrument } from "@/flavors/surface/components/instruments/use-instrument";
import { pad2, Seg } from "@/flavors/surface/components/ui/seg";
import { soundsIfReady } from "@/flavors/surface/lib/sound/on-demand";
import { cn } from "@/flavors/surface/lib/utils";

import { useDragValue } from "@/components/semantic/showcase/use-drag-value";
import { useSectionProgress } from "@/components/semantic/showcase/use-section-progress";

export type TransportSection = {
  id: string;
  /** The section's own heading, when it has one; never invented. */
  heading?: string | undefined;
  /** Reading time, in seconds. */
  seconds: number;
};

/** Jog range: thousandths of the notes. Two turns of the wheel run the whole tape. */
const JOG = 1000;
const JOG_TURN = 720;

const moving = () => document.documentElement.dataset.motion === "on";
const clock = (seconds: number) => {
  const s = Math.max(0, Math.round(seconds));
  return { m: pad2(Math.min(99, Math.floor(s / 60))), s: pad2(s % 60) };
};

/**
 * The soloed channel's tape transport over the case study's sections:
 * Rewind and Fast-forward step a section, Play runs the notes past at
 * reading pace (with motion off it steps a section at a time), Stop holds,
 * and Locate keys jump to a section. The counter is the reading position
 * in minutes and seconds of reading time, and the seven-segment display is
 * the section number. The jog wheel scrubs the notes: its value is a native
 * range input, and the 3D wheel is its face. Scrolling the page moves all of
 * them, so the transport and the page never disagree.
 */
export function Transport({
  sections,
  article,
  className,
}: {
  sections: readonly TransportSection[];
  /** The id of the element that holds every section (the tape). */
  article: string;
  className?: string;
}) {
  const ids = React.useMemo(() => sections.map((s) => s.id), [sections]);
  const { index, overall } = useSectionProgress(ids, { steps: 40 });
  const current = Math.max(0, index);
  const total = sections.reduce((sum, s) => sum + s.seconds, 0);
  const [playing, setPlaying] = React.useState(false);

  const locate = React.useCallback(
    (i: number) => {
      const target = sections[Math.min(Math.max(i, 0), sections.length - 1)];
      if (!target) return;
      document.getElementById(target.id)?.scrollIntoView({
        block: "start",
        behavior: moving() ? "smooth" : "auto",
      });
      soundsIfReady((sounds) => sounds.knobSounds.detent(i, sections.length));
    },
    [sections]
  );

  /** Scroll so the tape is `fraction` of the way through. */
  const scrub = React.useCallback(
    (fraction: number) => {
      const tape = document.getElementById(article);
      if (!tape) return;
      const top = tape.getBoundingClientRect().top + window.scrollY;
      const run = Math.max(0, tape.offsetHeight - window.innerHeight * 0.5);
      window.scrollTo({ top: top - window.innerHeight * 0.3 + fraction * run });
    },
    [article]
  );

  const {
    inputProps: jogInput,
    surfaceRef: jogSurface,
    fraction: jogFraction,
    dragging: jogDragging,
  } = useDragValue({
    min: 0,
    max: JOG,
    value: Math.round(overall * JOG),
    onChange: (value) => scrub(value / JOG),
    axis: "angle",
    angleSpan: JOG_TURN,
  });

  const {
    rootRef: wheelRoot,
    hostRef: wheelHost,
    handle: wheel,
  } = useInstrument((host, options) =>
    import("@/flavors/surface/components/scene/instruments/jog").then((m) =>
      m.attachJog(host, options, jogFraction * JOG_TURN)
    )
  );
  React.useEffect(() => {
    wheel.current?.turn(jogFraction * JOG_TURN);
  }, [wheel, jogFraction]);
  React.useEffect(() => {
    wheel.current?.press(jogDragging);
  }, [wheel, jogDragging]);

  // Where a stepped play starts: read when Play is pressed, not a reason to restart it.
  const startFrom = React.useEffectEvent(() => Math.max(0, index));

  // Play: the tape runs at reading pace until it ends or the reader takes over.
  React.useEffect(() => {
    if (!playing) return;
    const tape = document.getElementById(article);
    if (!tape) return;
    const stop = () => setPlaying(false);
    const grabbed = (event: Event) => {
      if (
        event.target instanceof Element &&
        event.target.closest("[data-transport]")
      )
        return;
      stop();
    };
    window.addEventListener("wheel", stop, { passive: true });
    window.addEventListener("touchstart", stop, { passive: true });
    window.addEventListener("keydown", grabbed);
    window.addEventListener("pointerdown", grabbed);
    let frame = 0;
    let timer = 0;
    if (moving()) {
      const speed = tape.offsetHeight / Math.max(total, 1);
      let last = performance.now();
      const run = (now: number) => {
        const dt = Math.min(0.1, (now - last) / 1000);
        last = now;
        const end =
          tape.getBoundingClientRect().bottom - window.innerHeight * 0.7;
        if (end <= 0) return stop();
        window.scrollBy(0, speed * dt);
        frame = requestAnimationFrame(run);
      };
      frame = requestAnimationFrame(run);
    } else {
      const step = (i: number) => {
        const section = sections[i];
        if (!section) return stop();
        locate(i);
        timer = window.setTimeout(() => step(i + 1), section.seconds * 1000);
      };
      const from = startFrom();
      step(from + 1 < sections.length ? from + 1 : 0);
    }
    return () => {
      cancelAnimationFrame(frame);
      window.clearTimeout(timer);
      window.removeEventListener("wheel", stop);
      window.removeEventListener("touchstart", stop);
      window.removeEventListener("keydown", grabbed);
      window.removeEventListener("pointerdown", grabbed);
    };
  }, [playing, article, total, sections, locate]);

  const at = clock(overall * total);
  const of = clock(total);

  return (
    <div
      data-transport
      data-print="hide"
      className={cn(
        "mod grid gap-3 p-3 sm:grid-cols-[auto_minmax(0,1fr)_auto] sm:items-center sm:gap-5 sm:p-3.5",
        className
      )}
    >
      <div
        aria-hidden
        className="glass flex items-end gap-4 px-3.5 pt-2 pb-2.5"
      >
        <div>
          <p className="legend mb-1 text-[0.6875rem]">Sec</p>
          <Seg value={pad2(current + 1)} className="h-8" />
        </div>
        <div>
          <p className="legend mb-1 text-[0.6875rem]">Tape</p>
          <span className="flex items-end gap-1">
            <Seg value={at.m} className="h-8" />
            <span className="mb-1 font-display text-lg leading-none text-lcd-ink">
              :
            </span>
            <Seg value={at.s} className="h-8" />
          </span>
        </div>
        <p className="legend mb-1 text-[0.6875rem] max-sm:hidden">
          of {of.m}:{of.s}
        </p>
      </div>

      <div className="grid min-w-0 gap-2">
        <div
          role="group"
          aria-label="Transport"
          className="flex flex-wrap gap-1.5"
        >
          <button
            type="button"
            data-voice="key"
            onClick={() => locate(current - 1)}
            disabled={current === 0}
            className="key key-sm"
          >
            <span aria-hidden>◀◀</span>
            <span className="sr-only">Previous section</span>
          </button>
          <button
            type="button"
            aria-pressed={playing}
            onClick={() => setPlaying((on) => !on)}
            className="key key-sm min-w-[5.5rem]"
          >
            <span
              aria-hidden
              className="led"
              data-on={playing ? "" : undefined}
            />
            {playing ? "Stop" : "Play"}
          </button>
          <button
            type="button"
            onClick={() => locate(current + 1)}
            disabled={current >= sections.length - 1}
            className="key key-sm"
          >
            <span aria-hidden>▶▶</span>
            <span className="sr-only">Next section</span>
          </button>
        </div>
        <ol aria-label="Locate" className="flex flex-wrap gap-1.5">
          {sections.map((section, i) => (
            <li key={section.id}>
              <a
                href={`#${section.id}`}
                aria-current={i === current ? "location" : undefined}
                title={section.heading}
                onClick={(event) => {
                  event.preventDefault();
                  history.replaceState(null, "", `#${section.id}`);
                  locate(i);
                }}
                className="key key-sm min-w-9 px-2 aria-[current]:shadow-[inset_0_1px_0_var(--color-hi),0_0_0_1px_var(--color-ink-3),inset_0_2px_4px_rgb(0_0_0/0.14)]"
              >
                <span
                  aria-hidden
                  className="led"
                  data-on={i === current ? "" : undefined}
                />
                <span className="sr-only">Locate section </span>
                {i + 1}
              </a>
            </li>
          ))}
        </ol>
      </div>

      <div className="flex items-center gap-3 justify-self-start sm:justify-self-end">
        <span
          ref={wheelRoot}
          className="jog relative block size-[6.5rem] shrink-0 sm:size-[7.5rem]"
        >
          <span
            ref={jogSurface}
            aria-hidden
            data-cursor="Scrub"
            className="absolute inset-0 cursor-grab rounded-full active:cursor-grabbing"
          >
            <span
              data-bench-poster
              className="jog-poster"
              style={{ rotate: `${jogFraction * JOG_TURN}deg` }}
            />
            <span
              ref={wheelHost}
              data-bench-host
              className="pointer-events-none absolute inset-0"
            />
          </span>
        </span>
        <label className="grid gap-1">
          <span className="legend text-[0.6875rem]">Jog</span>
          <input
            {...jogInput}
            type="range"
            aria-valuetext={`${at.m}:${at.s} of ${of.m}:${of.s}`}
            className="jog-input"
          />
        </label>
      </div>
    </div>
  );
}
