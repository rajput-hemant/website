"use client";

import * as React from "react";
import Image from "next/image";
import {
  initialRecipe,
  onRecipe,
  recipeState,
} from "@/flavors/ebru/lib/marbling/recipe-store";
import { request } from "@/flavors/ebru/lib/marbling/requests";

/** The still pull is hung at most this wide, in CSS pixels. */
const HUNG_MAX = 720;

/**
 * The end of the recipe: lay the paper on the size and lift it. The bath
 * copies whatever is floating (the recipe's sheet, or the reader's own if
 * they worked it), lifts it off, and the pull is hung here to keep.
 */
export function PullBench({ name, file }: { name: string; file: string }) {
  const { pulled, aspect, empty, waiting } = React.useSyncExternalStore(
    onRecipe,
    recipeState,
    initialRecipe
  );
  const hung = React.useRef<HTMLElement>(null);
  const seen = React.useRef<string | null>(null);
  React.useEffect(() => {
    // A new pull is hung under the button: bring it into view.
    if (!pulled || pulled === seen.current) return;
    seen.current = pulled;
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    hung.current?.scrollIntoView({
      block: "nearest",
      behavior: reduce ? "auto" : "smooth",
    });
  }, [pulled]);
  return (
    <div className="eb-pull-bench grid gap-5">
      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          data-voice="pluck"
          disabled={empty}
          aria-disabled={waiting || undefined}
          aria-describedby="eb-pull-state"
          onClick={() => {
            if (!waiting) request("pull");
          }}
          className="eb-open press disabled:opacity-50 aria-disabled:opacity-60"
        >
          {waiting ? "Pulling when it is made" : "Pull the sheet"}
        </button>
        {pulled ? (
          <a href={pulled} download={file} className="eb-open press">
            Save your sheet
          </a>
        ) : null}
      </div>
      <p
        id="eb-pull-state"
        role="status"
        className="min-h-[1.6em] text-sm text-soft"
      >
        {waiting
          ? "The comb is still in the size: the sheet is finished first, then the paper goes down."
          : empty
            ? "The size is clean: Pull again, under the bath, throws the sheet anew."
            : ""}
      </p>
      {pulled ? (
        <figure ref={hung} className="eb-your-pull scroll-mb-8">
          <span className="eb-mount block p-[5%]">
            <span
              className="eb-tipped relative block"
              style={{ aspectRatio: String(aspect) }}
            >
              <Image
                src={pulled}
                alt={`Your pull of the ${name} sheet, as it lay in the bath`}
                fill
                unoptimized
                sizes="(min-width: 64rem) 40vw, 100vw"
                className="object-cover"
              />
            </span>
          </span>
          <figcaption className="mt-3 text-sm text-soft">
            Your pull, hung to dry: the sheet as it lay in the bath when you
            lifted it.
          </figcaption>
        </figure>
      ) : null}
    </div>
  );
}

/**
 * The pull where the bath is held still (motion off, no WebGL, or a
 * device that stepped down): there is no size to lay paper on, so the
 * sheet is taken as the book keeps it (`pull`, the page's own), pulled
 * afresh at the size it is hung here at the screen's density (never the
 * small plate stretched), and hung to keep, the same bench and the same
 * buttons as the live one.
 */
export function StillBench({
  name,
  file,
  pull: sheet,
}: {
  name: string;
  file: string;
  pull: string;
}) {
  const [pulled, setPulled] = React.useState<string | null>(null);
  const [missing, setMissing] = React.useState(false);
  const [busy, setBusy] = React.useState(false);
  const bench = React.useRef<HTMLDivElement>(null);
  const hung = React.useRef<HTMLElement>(null);
  React.useEffect(
    () => () => {
      if (pulled) URL.revokeObjectURL(pulled);
    },
    [pulled]
  );
  React.useEffect(() => {
    if (!pulled) return;
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    hung.current?.scrollIntoView({
      block: "nearest",
      behavior: reduce ? "auto" : "smooth",
    });
  }, [pulled]);
  const pull = () => {
    if (busy) return;
    // The hung sheet is 90% of the bench (its mount's 5% margins).
    const wide = (bench.current?.offsetWidth ?? HUNG_MAX) * 0.9;
    const side = Math.round(
      Math.min(HUNG_MAX, wide) * Math.min(2, devicePixelRatio || 1)
    );
    setBusy(true);
    setMissing(false);
    void import("../book/painter")
      .then((p) => p.pullSized(sheet, "square", side, side))
      .then((canvas) => {
        const done = canvas.dataset.pulled;
        if (done !== "gpu" && done !== "script") {
          setBusy(false);
          setMissing(true);
          return;
        }
        canvas.toBlob((blob) => {
          setBusy(false);
          if (blob) setPulled(URL.createObjectURL(blob));
          else setMissing(true);
        }, "image/png");
      });
  };
  return (
    <div ref={bench} className="eb-pull-bench grid gap-5">
      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          data-voice="pluck"
          aria-describedby="eb-still-pull-state"
          aria-disabled={busy || undefined}
          onClick={pull}
          className="eb-open press aria-disabled:opacity-60"
        >
          Pull the sheet
        </button>
        {pulled ? (
          <a href={pulled} download={file} className="eb-open press">
            Save your sheet
          </a>
        ) : null}
      </div>
      <p
        id="eb-still-pull-state"
        role="status"
        className="min-h-[1.6em] text-sm text-soft"
      >
        {busy
          ? "The paper is down: the sheet is being lifted."
          : missing
            ? "The sheet could not be pulled here: try again in a moment."
            : "The bath is held still here, so the sheet is pulled as the book keeps it."}
      </p>
      {pulled ? (
        <figure ref={hung} className="eb-your-pull scroll-mb-8">
          <span className="eb-mount block p-[5%]">
            <span className="eb-tipped relative block aspect-square max-w-[45rem]">
              <Image
                src={pulled}
                alt={`Your pull of the ${name} sheet, as the book keeps it`}
                fill
                unoptimized
                sizes="(min-width: 64rem) 40vw, 100vw"
                className="object-cover"
              />
            </span>
          </span>
          <figcaption className="mt-3 text-sm text-soft">
            Your pull, hung to dry: the sheet as the book keeps it.
          </figcaption>
        </figure>
      ) : null}
    </div>
  );
}
