"use client";

import * as React from "react";
import { useInstrument } from "@/flavors/surface/components/instruments/use-instrument";
import { pad2, Seg } from "@/flavors/surface/components/ui/seg";
import { soundsIfReady } from "@/flavors/surface/lib/sound/on-demand";
import { cn } from "@/flavors/surface/lib/utils";

import { useDragValue } from "@/components/semantic/showcase/use-drag-value";
import { useSectionProgress } from "@/components/semantic/showcase/use-section-progress";

import { takeAt, takeStarts } from "./tape-head";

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

const JOG_KEYS = new Map<string, { unit: "second" | "section"; step: number }>([
  ["ArrowRight", { unit: "second", step: 1 }],
  ["ArrowUp", { unit: "second", step: 1 }],
  ["ArrowLeft", { unit: "second", step: -1 }],
  ["ArrowDown", { unit: "second", step: -1 }],
  ["PageUp", { unit: "section", step: 1 }],
  ["PageDown", { unit: "section", step: -1 }],
]);

const moving = () => document.documentElement.dataset.motion === "on";
const clock = (seconds: number) => {
  const s = Math.max(0, Math.round(seconds));
  return { m: pad2(Math.min(99, Math.floor(s / 60))), s: pad2(s % 60) };
};

/**
 * The soloed channel's tape transport over the case study's sections:
 * Rewind and Fast-forward step a section, Play runs the tape in real time
 * (each take lasts its reading time; the take playing is lit and the page
 * follows it when it is off screen), Stop holds the head, and Locate keys
 * jump to a section. The counter is the head in minutes and seconds of
 * reading time, and the seven-segment display is the take number. The jog wheel scrubs the notes: its value is a native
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
  const { index, progress } = useSectionProgress(ids, { steps: 40 });
  const starts = React.useMemo(
    () => takeStarts(sections.map((s) => s.seconds)),
    [sections]
  );
  const total = sections.reduce((sum, s) => sum + s.seconds, 0);
  const [playing, setPlaying] = React.useState(false);
  // The tape head, in seconds of reading time. Null: it follows the scroll.
  const [held, setHeld] = React.useState<number | null>(null);

  const fromScroll =
    index < 0
      ? 0
      : (starts[index] ?? 0) + progress * (sections[index]?.seconds ?? 0);
  const head = Math.min(total, Math.max(0, held ?? fromScroll));
  const current = takeAt(starts, head);
  const headRef = React.useRef(head);
  React.useEffect(() => {
    headRef.current = head;
  }, [head]);

  /** Scroll a section to the top, only when it is not already in view. */
  const show = React.useCallback(
    (i: number, always: boolean) => {
      const target = sections[i];
      const el = target && document.getElementById(target.id);
      if (!el) return;
      const box = el.getBoundingClientRect();
      if (!always && box.top >= 0 && box.top < window.innerHeight * 0.6) return;
      el.scrollIntoView({
        block: "start",
        behavior: moving() ? "smooth" : "auto",
      });
    },
    [sections]
  );

  const locate = React.useCallback(
    (i: number) => {
      const n = Math.min(Math.max(i, 0), sections.length - 1);
      if (!sections[n]) return;
      setHeld(starts[n] ?? 0);
      show(n, true);
      soundsIfReady((sounds) => sounds.knobSounds.detent(n, sections.length));
    },
    [sections, starts, show]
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

  // Arrows move the head a second, Page Up and Down a section: the range's
  // own step is a thousandth of the tape, too fine to hear.
  const jogKey = (event: React.KeyboardEvent<HTMLInputElement>) => {
    const by = JOG_KEYS.get(event.key);
    if (by === undefined || total <= 0) return;
    event.preventDefault();
    if (by.unit === "section") {
      locate(current + by.step);
      return;
    }
    const next = Math.min(total, Math.max(0, head + by.step));
    setHeld(next);
    scrub(next / total);
  };

  const {
    inputProps: jogInput,
    surfaceRef: jogSurface,
    fraction: jogFraction,
    dragging: jogDragging,
  } = useDragValue({
    min: 0,
    max: JOG,
    value: total > 0 ? Math.round((head / total) * JOG) : 0,
    onChange: (value) => {
      setHeld((value / JOG) * total);
      scrub(value / JOG);
    },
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

  // Play: the tape runs in real time from the head, a take at a time, and
  // the page follows a take only when it is off screen. With motion off the
  // counter ticks once a second. The reader scrolling or pressing a key
  // elsewhere takes over, and the head then follows the scroll again.
  React.useEffect(() => {
    if (!playing) return;
    const takeOver = () => {
      setPlaying(false);
      setHeld(null);
    };
    const grabbed = (event: Event) => {
      if (
        event.target instanceof Element &&
        event.target.closest("[data-transport]")
      )
        return;
      takeOver();
    };
    window.addEventListener("wheel", takeOver, { passive: true });
    window.addEventListener("touchstart", grabbed, { passive: true });
    window.addEventListener("keydown", grabbed);
    window.addEventListener("pointerdown", grabbed);
    let at = headRef.current >= total - 0.05 ? 0 : headRef.current;
    let take = -1;
    let last = performance.now();
    let frame = 0;
    let timer = 0;
    const tick = (now: number) => {
      at = Math.min(total, at + (now - last) / 1000);
      last = now;
      const i = takeAt(starts, at);
      if (i !== take) {
        take = i;
        show(i, false);
      }
      setHeld(at);
      if (at >= total) {
        setPlaying(false);
        return false;
      }
      return true;
    };
    if (moving()) {
      const run = (now: number) => {
        if (tick(now)) frame = requestAnimationFrame(run);
      };
      frame = requestAnimationFrame(run);
    } else {
      tick(last);
      timer = window.setInterval(() => {
        if (!tick(performance.now())) window.clearInterval(timer);
      }, 1000);
    }
    return () => {
      cancelAnimationFrame(frame);
      window.clearInterval(timer);
      window.removeEventListener("wheel", takeOver);
      window.removeEventListener("touchstart", grabbed);
      window.removeEventListener("keydown", grabbed);
      window.removeEventListener("pointerdown", grabbed);
    };
  }, [playing, total, starts, show]);

  // A head set by the transport lets go once the reader scrolls themselves.
  const holding = held !== null && !playing;
  React.useEffect(() => {
    if (!holding) return;
    const release = () => setHeld(null);
    window.addEventListener("wheel", release, { passive: true });
    window.addEventListener("touchmove", release, { passive: true });
    return () => {
      window.removeEventListener("wheel", release);
      window.removeEventListener("touchmove", release);
    };
  }, [holding]);

  // The take being played is lit on the tape; the others dim.
  const lit = playing ? sections[current]?.id : undefined;
  React.useEffect(() => {
    if (!lit) return;
    const el = document.getElementById(lit);
    el?.setAttribute("data-take-playing", "");
    return () => el?.removeAttribute("data-take-playing");
  }, [lit]);

  const at = clock(head);
  const of = clock(total);

  return (
    <div
      data-transport
      data-playing={playing ? "" : undefined}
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
        <label className="relative grid gap-1">
          <span className="legend text-[0.6875rem]">Jog</span>
          <span aria-hidden className="matrix text-[0.875rem]">
            {at.m}:{at.s}
          </span>
          <span aria-hidden className="legend text-[0.625rem] text-ink-2">
            Drag to scrub
          </span>
          <input
            {...jogInput}
            type="range"
            onKeyDown={jogKey}
            aria-valuetext={`${at.m}:${at.s} of ${of.m}:${of.s}`}
            className="jog-input"
          />
        </label>
      </div>
    </div>
  );
}
