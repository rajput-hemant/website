"use client";

import * as React from "react";
import Link from "next/link";
import {
  HandleHint,
  LookInside,
} from "@/flavors/kiln/components/vessel/look-inside";
import { Stage } from "@/flavors/kiln/components/vessel/stage";
import { catalogueNo, type Piece } from "@/flavors/kiln/lib/catalogue";
import { cn } from "@/flavors/kiln/lib/utils";

import { Caption } from "./caption";
import { FinishChip } from "./finish-chip";
import { ThrowAgain } from "./throw-again";

/**
 * The pieces on the wheel today: a short list beside the stage. Choosing
 * one throws it (the list items are toggle buttons, one pressed) and its
 * caption follows; each caption links on to the piece's own page.
 */
export function OnTheWheel({
  pieces,
  intro,
  className,
}: {
  pieces: readonly Piece[];
  /** The page's own heading and lede, set above the list. */
  intro: React.ReactNode;
  className?: string;
}) {
  const [chosen, setChosen] = React.useState(0);
  // Nothing is announced until a visitor chooses; then one short line.
  const [picked, setPicked] = React.useState(false);
  const piece = pieces[chosen] ?? pieces[0];
  const id = React.useId();
  if (!piece) return <div className={className}>{intro}</div>;
  return (
    <div
      className={cn(
        "grid gap-x-14 gap-y-10 lg:grid-cols-12 lg:grid-rows-[auto_1fr] lg:gap-y-0",
        className
      )}
    >
      {/* Phones see the pot under the name; from lg it stands beside both. */}
      <div className="lg:col-span-5 lg:row-start-1">{intro}</div>
      <figure className="home-figure m-0 lg:col-span-7 lg:col-start-6 lg:row-span-2 lg:row-start-1">
        <Stage
          board={piece.board}
          route="home"
          className="mx-auto w-full max-w-[min(100%,calc((100svh-8rem)*0.8))]"
        >
          <div className="absolute top-0 right-0 z-20 p-2 sm:p-3">
            <LookInside />
          </div>
          <HandleHint className="absolute inset-x-0 bottom-0 z-20 flex h-[11.5%] items-center justify-center px-3" />
        </Stage>
        <figcaption className="mx-auto mt-5 grid w-full max-w-[min(100%,calc((100svh-8rem)*0.8))] gap-4">
          {/*
            The caption is read in place; a choice announces only the piece
            and its form, not the whole caption again.
          */}
          <p aria-live="polite" className="sr-only">
            {picked
              ? `${catalogueNo(piece.n)}, ${piece.name}: ${piece.form.toLowerCase()} on the stage.`
              : ""}
          </p>
          <Caption piece={piece} />
          <p className="flex flex-wrap items-center justify-between gap-x-6 gap-y-1">
            <Link
              href={`/projects/${piece.slug}`}
              className="inline-flex min-h-11 items-center text-sm font-medium underline decoration-line-strong underline-offset-[0.3em] fine:hover:text-accent fine:hover:decoration-accent"
            >
              The full entry for {piece.name}
            </Link>
            <ThrowAgain />
          </p>
        </figcaption>
      </figure>
      {/* A screen control: paper shows the piece on the stage only. */}
      <div data-print="hide" className="lg:col-span-5 lg:row-start-2 lg:pt-12">
        <p id={`${id}-label`} className="label">
          On the wheel <span aria-hidden>·</span> choose a piece to throw it
        </p>
        <ul
          aria-labelledby={`${id}-label`}
          className="mt-3 border-t border-line-strong"
        >
          {pieces.map((p, i) => (
            <li key={p.slug} className="border-b border-line">
              <button
                type="button"
                aria-pressed={i === chosen}
                onClick={() => {
                  setChosen(i);
                  setPicked(true);
                }}
                className="group grid min-h-14 w-full grid-cols-[3.75rem_minmax(0,1fr)_auto] items-center gap-x-3 py-2.5 text-left"
              >
                <span className="label figures group-aria-pressed:text-accent">
                  {catalogueNo(p.n)}
                </span>
                <span className="min-w-0">
                  <span className="block truncate font-display text-[1.375rem] leading-tight font-semibold transition-colors duration-(--duration-ui) group-aria-pressed:text-accent fine:group-hover:text-accent">
                    {p.name}
                  </span>
                  <span className="block truncate text-sm text-soft">
                    {p.form}, {p.glaze.toLowerCase()}
                  </span>
                </span>
                <FinishChip piece={p} />
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
