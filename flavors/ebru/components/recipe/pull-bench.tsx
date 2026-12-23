"use client";

import * as React from "react";
import Image from "next/image";
import {
  initialRecipe,
  onRecipe,
  recipeState,
} from "@/flavors/ebru/lib/marbling/recipe-store";
import { request } from "@/flavors/ebru/lib/marbling/requests";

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
 * sheet is taken as the book keeps it, from the plate the page has
 * already painted (`figure` holds it), and hung here to keep, the same
 * bench and the same buttons as the live one.
 */
export function StillBench({
  name,
  file,
  figure,
}: {
  name: string;
  file: string;
  figure: string;
}) {
  const [pulled, setPulled] = React.useState<string | null>(null);
  const [missing, setMissing] = React.useState(false);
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
    const source = document
      .getElementById(figure)
      ?.querySelector<HTMLCanvasElement>(
        'canvas[data-pulled="gpu"], canvas[data-pulled="script"]'
      );
    if (!source) {
      setMissing(true);
      return;
    }
    setMissing(false);
    source.toBlob((blob) => {
      if (blob) setPulled(URL.createObjectURL(blob));
    }, "image/png");
  };
  return (
    <div className="eb-pull-bench grid gap-5">
      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          data-voice="pluck"
          aria-describedby="eb-still-pull-state"
          onClick={pull}
          className="eb-open press"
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
        {missing
          ? "The plate is still being drawn: try again in a moment."
          : "The bath is held still here, so the sheet is pulled as the book keeps it."}
      </p>
      {pulled ? (
        <figure ref={hung} className="eb-your-pull scroll-mb-8">
          <span className="eb-mount block p-[5%]">
            <span className="eb-tipped relative block aspect-square">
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
