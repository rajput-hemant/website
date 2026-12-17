"use client";

import * as React from "react";
import Link from "next/link";
import type { CssVars } from "@/flavors/calibre/lib/css-vars";
import { encodeBoard, jewelItem } from "@/flavors/calibre/lib/scene/poses";
import { cn } from "@/flavors/calibre/lib/utils";

import { pad2 } from "@/lib/pad2";
import { forwardTypes } from "@/lib/showcase/view-transition";
import { useDragValue } from "@/components/semantic/showcase/use-drag-value";

/** One jewel on the register's bezel: what the dial card reads. */
export type RegisterJewel = {
  n: number;
  slug: string;
  name: string;
  tagline: string;
  year: number | null;
  /** The watchmaker's word for its state, and its pip. */
  state: string;
  pip: "full" | "half" | "empty";
  stack: readonly string[];
};

/** Pixels of drag on the crown per jewel. */
const PER_JEWEL = 34;

/** Plays the crown's detent tick and a touch buzz, loaded on first turn. */
async function detent() {
  const [{ playVoice }, { voices }, { haptic }] = await Promise.all([
    import("@/lib/sound"),
    import("@/flavors/calibre/lib/sound/voices"),
    import("@/lib/haptics"),
  ]);
  playVoice(voices.tick);
  haptic("select");
}

/**
 * The jewel register: every project set as a stone in the case's bezel,
 * the movement turning in the window, and a crown at three o'clock. Turn
 * the crown (drag it up or down, scroll over it, or use the arrow keys on
 * its slider) and the bezel turns one stone per click with a detent; the
 * stone at XII is the selected jewel, and its card reads in the dial's
 * centre (below the case on a narrow screen). A click on any stone turns
 * it to XII. The movement in the window turns with the bezel and lights the
 * selected jewel. The parts list under the case is the same register as
 * plain links: the first paint, the screen reader's and the no-JS page.
 */
export function RegisterCase({
  jewels,
  children,
}: {
  jewels: readonly RegisterJewel[];
  /** The movement: the scene slot, server rendered. */
  children: React.ReactNode;
}) {
  const count = jewels.length;
  const caseRef = React.useRef<HTMLDivElement>(null);
  const [index, setIndex] = React.useState(0);
  const [turned, setTurned] = React.useState(false);
  const crown = useDragValue({
    min: 0,
    max: Math.max(0, count - 1),
    step: 1,
    value: index,
    onChange: (next) => {
      setTurned(true);
      setIndex(next);
      void detent();
    },
    axis: "y",
    span: PER_JEWEL * Math.max(1, count - 1),
  });
  const { setValue, surfaceRef } = crown;

  // The movement turns with the bezel and lights the jewel at XII.
  React.useEffect(() => {
    const slot =
      caseRef.current?.querySelector<HTMLElement>("[data-scene-slot]");
    if (!slot) return;
    slot.dataset.sceneBoard = encodeBoard({
      jewels: count,
      lit: index + 1,
      dial: index,
    });
  }, [count, index]);

  // Pointing at a row of the parts list lights that jewel in the movement:
  // the shared scene contract reads `data-scene-item`.
  React.useEffect(() => {
    for (const row of document.querySelectorAll<HTMLElement>(
      "[data-project-list] [data-project]"
    )) {
      const i = Number(row.dataset.index);
      if (Number.isInteger(i)) row.dataset.sceneItem = jewelItem(i + 1);
    }
  }, []);

  // A wheel over the crown turns it a click per notch; the page scrolls
  // everywhere else.
  const crownEl = React.useRef<HTMLElement | null>(null);
  const attachCrown = React.useCallback(
    (el: HTMLElement | null) => {
      crownEl.current = el;
      surfaceRef(el);
    },
    [surfaceRef]
  );
  const onWheel = React.useEffectEvent((e: WheelEvent, acc: { n: number }) => {
    const next = index + Math.sign(e.deltaY);
    if (next < 0 || next >= count) return;
    e.preventDefault();
    acc.n += Math.abs(e.deltaY);
    if (acc.n < 40) return;
    acc.n = 0;
    setValue(next);
  });
  React.useEffect(() => {
    const el = crownEl.current;
    if (!el) return;
    const acc = { n: 0 };
    const wheel = (e: WheelEvent) => onWheel(e, acc);
    el.addEventListener("wheel", wheel, { passive: false });
    return () => el.removeEventListener("wheel", wheel);
  }, []);

  const current = jewels[index];
  const step = 360 / Math.max(1, count);
  const vars: CssVars = { "--dial": index, "--step": `${step}deg` };
  const valueText = current
    ? `Jewel ${pad2(current.n)} of ${count}, ${current.name}`
    : "";

  return (
    <div
      data-register
      className="@container/register mx-auto w-full max-w-[min(46rem,calc(100svh-12rem))] min-w-[min(100%,20rem)]"
      style={vars}
    >
      <div ref={caseRef} className="relative aspect-square w-full">
        {/* The band: a rhodium bezel with minute ticks, set with stones. */}
        <svg
          viewBox="0 0 600 600"
          aria-hidden
          focusable="false"
          className="bezel absolute inset-0 block size-full rounded-full shadow-case"
        >
          <circle className="band" cx="300" cy="300" r="296" />
          <circle className="well" cx="300" cy="300" r="238" />
          {Array.from({ length: 60 }, (_, i) => {
            const a = ((i * 6 - 90) * Math.PI) / 180;
            const r0 = i % 5 === 0 ? 246 : 242;
            return (
              <line
                key={i}
                className="tick"
                x1={300 + Math.cos(a) * r0}
                y1={300 + Math.sin(a) * r0}
                x2={300 + Math.cos(a) * 238}
                y2={300 + Math.sin(a) * 238}
                strokeWidth={i % 5 === 0 ? 2 : 1}
                strokeOpacity={0.6}
              />
            );
          })}
        </svg>
        {/* The window, with the movement in it. */}
        <div className="absolute inset-[13%] overflow-hidden rounded-full bg-well">
          {children}
        </div>
        {/* The stones, on a ring that turns so the selected one is at XII. */}
        <div aria-hidden className="register-ring absolute inset-0">
          {jewels.map((jewel, i) => (
            <button
              key={jewel.slug}
              type="button"
              tabIndex={-1}
              data-current={i === index ? "" : undefined}
              onClick={() => setValue(i)}
              className="register-stone"
              style={stoneVars(i)}
            >
              <span className="register-gem" data-pip={jewel.pip}>
                {pad2(jewel.n)}
              </span>
            </button>
          ))}
        </div>
        {/* The index at XII that the selected stone turns under. */}
        <span
          aria-hidden
          className="pointer-events-none absolute top-[0.6%] left-1/2 h-[3%] w-[2.2%] -translate-x-1/2 bg-steel [clip-path:polygon(0_0,100%_0,50%_100%)]"
        />
        {/* The dial: the selected jewel's card in the centre, when there is room. */}
        <div className="pointer-events-none absolute inset-[29%] hidden place-items-center rounded-full @[34rem]/register:grid">
          <DialCard jewel={current} count={count} inDial />
        </div>
        {/* The crown at three o'clock: drag it, scroll over it, or use its slider. */}
        <label
          ref={attachCrown}
          className={cn(
            "register-crown absolute top-1/2 -right-[3.4%] h-[13%] w-[5.4%] -translate-y-1/2 cursor-ns-resize rounded-[3px] focus-within:outline-2 focus-within:outline-offset-4 focus-within:outline-focus",
            crown.dragging && "cursor-grabbing"
          )}
        >
          <span className="sr-only">Turn the crown to choose a jewel</span>
          <input
            {...crown.inputProps}
            type="range"
            aria-valuetext={valueText}
            className="sr-only"
          />
        </label>
      </div>

      <div className="mt-6 flex items-center justify-center gap-3">
        <button
          type="button"
          onClick={() => setValue(index - 1)}
          disabled={index === 0}
          className="press inline-flex min-h-11 items-center gap-2 rounded-full px-4 spec text-spec-lg text-ink shadow-[inset_0_0_0_1px_var(--color-line-strong)] transition-[color,box-shadow,opacity] duration-(--duration-ui) disabled:opacity-40 fine:enabled:hover:shadow-[inset_0_0_0_1px_var(--color-ink)]"
        >
          <span aria-hidden>↺</span> Turn back
        </button>
        <p aria-hidden className="spec">
          <span className="hidden fine:inline">drag the crown</span>
          <span className="fine:hidden">or swipe the crown</span>
        </p>
        <button
          type="button"
          onClick={() => setValue(index + 1)}
          disabled={index === count - 1}
          className="press inline-flex min-h-11 items-center gap-2 rounded-full px-4 spec text-spec-lg text-ink shadow-[inset_0_0_0_1px_var(--color-line-strong)] transition-[color,box-shadow,opacity] duration-(--duration-ui) disabled:opacity-40 fine:enabled:hover:shadow-[inset_0_0_0_1px_var(--color-ink)]"
        >
          Turn on <span aria-hidden>↻</span>
        </button>
      </div>

      {/* Below the case when the dial is too small to read in. */}
      <div className="mt-6 @[34rem]/register:hidden">
        <DialCard jewel={current} count={count} />
      </div>
      <p aria-live="polite" className="sr-only">
        {turned ? valueText : ""}
      </p>
    </div>
  );
}

const stoneVars = (i: number): CssVars => ({ "--i": i });

function DialCard({
  jewel,
  count,
  inDial = false,
}: {
  jewel: RegisterJewel | undefined;
  count: number;
  inDial?: boolean;
}) {
  if (!jewel) return null;
  return (
    <article
      key={jewel.slug}
      className={cn(
        "register-card grid justify-items-center text-center",
        inDial
          ? "pointer-events-auto size-full content-center rounded-full px-[12%]"
          : "engraving rounded-[3px] px-5 py-6"
      )}
    >
      <p className="spec">
        Jewel {pad2(jewel.n)} of {count}
        {jewel.year ? ` · ${jewel.year}` : ""}
      </p>
      <h2 className="mt-2 text-[clamp(1.75rem,1.2rem+1.6vw,2.5rem)] leading-[1.02] [overflow-wrap:anywhere]">
        {jewel.name}
      </h2>
      <p className="mt-2 line-clamp-3 max-w-[30ch] text-sm text-soft">
        {jewel.tagline}
      </p>
      <p className="mt-3 inline-flex items-center gap-2 spec text-ink">
        <span aria-hidden className="pip" data-pip={jewel.pip} />
        {jewel.state}
      </p>
      <Link
        href={`/projects/${jewel.slug}`}
        transitionTypes={forwardTypes()}
        className="mt-3 inline-flex min-h-11 items-center spec text-spec-lg text-steel underline decoration-current underline-offset-[0.45em] transition-[color] duration-(--duration-ui) fine:hover:text-ink"
      >
        Under the loupe{" "}
        <span aria-hidden className="ml-1.5">
          →
        </span>
        <span className="sr-only">: {jewel.name}</span>
      </Link>
    </article>
  );
}
