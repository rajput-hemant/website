"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import {
  SceneSlot,
  type Pin,
} from "@/flavors/maquette/components/site/scene-slot";
import { buttonClass } from "@/flavors/maquette/components/ui/button";
import {
  encodeBoard,
  parseBoard,
  type Material,
} from "@/flavors/maquette/lib/model";
import { setOnly, useModel } from "@/flavors/maquette/lib/model-store";
import { cn } from "@/flavors/maquette/lib/utils";

import { pad2 } from "@/lib/pad2";
import { clearHovered, setHovered } from "@/lib/scene/store";
import { forwardTypes } from "@/lib/showcase/view-transition";

/** What the vitrine beside the model says about a piece: facts from the catalogue only. */
export type IndexPiece = {
  slug: string;
  n: number;
  name: string;
  tagline: string;
  year: number | null;
  material: Material;
  word: string;
  meaning: string;
  size: string;
  stack: readonly string[];
};

const FILTERS: readonly { value: Material | null; label: string }[] = [
  { value: null, label: "Every piece" },
  { value: "card", label: "White card" },
  { value: "wood", label: "Basswood" },
  { value: "grey", label: "Grey card" },
];

const SWATCH: Record<Material, string> = {
  card: "bg-piece",
  wood: "bg-transparent shadow-[inset_0_0_0_1.5px_var(--color-wood)]",
  grey: "bg-grey",
  foam: "bg-foam",
};

/** The slug of the schedule row an event came from. */
const rowOf = (target: EventTarget | null) =>
  target instanceof Element
    ? (target.closest<HTMLElement>("[data-project]")?.dataset.slug ?? null)
    : null;

/**
 * The projects index as the site model: every piece on the plinth in its
 * own material. Choosing a piece (the step buttons, the arrow keys on them,
 * or focusing its row in the schedule) dollies the camera to it, lifts it,
 * stands the scale figure beside it and opens its vitrine on the right. The
 * material filter fades every other piece to foam. The schedule (`children`,
 * the shared project list) stays the page's list of links.
 */
export function SiteIndex({
  board,
  pins,
  pieces,
  opening = 0,
  children,
}: {
  board: string;
  pins: readonly Pin[];
  pieces: readonly IndexPiece[];
  /** The piece the vitrine shows before any is chosen: the newest standing one. */
  opening?: number;
  children: React.ReactNode;
}) {
  const router = useRouter();
  const [chosen, setChosen] = React.useState(-1);
  const only = useModel((s) => s.only);
  // Leaving the page leaves the next one unfiltered.
  React.useEffect(() => () => setOnly(null), []);
  // The vitrine is never empty: before a choice it shows the opening piece
  // with the whole site in view; a choice brings the camera to the piece.
  const piece = pieces[chosen];
  const shown = piece ?? pieces[opening] ?? pieces[0];
  const focused = piece
    ? encodeBoard({ ...parseBoard(board), focus: piece.slug })
    : board;
  const open = (slug: string) =>
    router.push(`/projects/${slug}`, { transitionTypes: forwardTypes() });

  const step = (by: number) =>
    setChosen((i) =>
      i < 0
        ? by > 0
          ? 0
          : pieces.length - 1
        : (i + by + pieces.length) % pieces.length
    );
  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowRight" || e.key === "ArrowDown") step(1);
    else if (e.key === "ArrowLeft" || e.key === "ArrowUp") step(-1);
    else if (e.key === "Escape") setChosen(-1);
    else return;
    e.preventDefault();
  };
  const choose = (slug: string | null) => {
    const i = pieces.findIndex((p) => p.slug === slug);
    if (i >= 0) setChosen(i);
  };

  return (
    <div className="grid gap-x-10 gap-y-6 lg:grid-cols-12">
      <div className="min-w-0 lg:col-span-8">
        <div className="relative">
          <SceneSlot
            route="projects"
            board={focused}
            // Singled out, only the chosen piece keeps its pin; the rest are context.
            pins={
              piece
                ? pins
                    .filter((pin) => pin.id === piece.slug)
                    .map((pin) => ({ ...pin, named: true }))
                : pins.map((pin) => ({
                    ...pin,
                    named: pin.named || pin.id === shown?.slug,
                  }))
            }
            label={
              piece
                ? `Piece ${pad2(piece.n)}, ${piece.name}, with a figure for scale`
                : `All ${pieces.length} pieces in their own material`
            }
            hint="Drag to turn · step through the pieces"
            stageClassName="aspect-[16/10] max-sm:aspect-[5/4]"
            frames={[
              { aspect: 16 / 10, className: "max-sm:hidden" },
              { aspect: 5 / 4, className: "sm:hidden" },
            ]}
          />
          {piece ? (
            // On a phone the vitrine is below the fold: the piece and its door sit right under the stage.
            <div className="mt-2 flex items-center justify-between gap-2 rounded-[2px] bg-raise py-1.5 pr-1.5 pl-3 shadow-vitrine sm:hidden">
              <p className="min-w-0 truncate text-sm">
                <span className="num">{pad2(piece.n)}</span> {piece.name}
              </p>
              <button
                type="button"
                onClick={() => open(piece.slug)}
                className={buttonClass({ size: "sm" })}
              >
                Cut it open <span className="sr-only">: {piece.name}</span>
                <span aria-hidden>→</span>
              </button>
            </div>
          ) : null}
        </div>
        <div
          role="group"
          aria-label="Step through the pieces"
          onKeyDown={onKeyDown}
          className="mt-3 flex flex-wrap items-center gap-2"
        >
          <button
            type="button"
            onClick={() => step(-1)}
            className={buttonClass({ variant: "outline", size: "sm" })}
          >
            <span aria-hidden>←</span> Previous piece
          </button>
          <button
            type="button"
            onClick={() => step(1)}
            className={buttonClass({ variant: "outline", size: "sm" })}
          >
            Next piece <span aria-hidden>→</span>
          </button>
          <button
            type="button"
            onClick={() => setChosen(-1)}
            disabled={!piece}
            className={buttonClass({ variant: "quiet", size: "sm" })}
          >
            Whole site
          </button>
        </div>
      </div>

      <aside
        aria-label="Vitrine"
        className="grid content-start gap-6 self-start lg:sticky lg:top-6 lg:col-span-4 lg:row-span-2"
      >
        <div
          aria-live="polite"
          className="rounded-[2px] bg-raise p-5 shadow-vitrine"
        >
          {shown ? (
            <div className="grid gap-3">
              <p className="num">
                {piece ? "In the vitrine" : "Newest on the site"} · Piece{" "}
                {pad2(shown.n)} of {pieces.length} · {shown.year ?? "Undated"}
              </p>
              <h2 className="font-display text-[clamp(1.75rem,1.2rem+1.6vw,2.5rem)] leading-[1] font-light tracking-[-0.025em]">
                {shown.name}
              </h2>
              <p className="leading-snug">{shown.tagline}</p>
              <p className="flex items-center gap-2 border-t border-line pt-3 num">
                <i
                  aria-hidden
                  className={cn(
                    "h-2.5 w-3.5 border border-piece-edge",
                    SWATCH[shown.material]
                  )}
                />
                <b className="font-medium text-ink">
                  {shown.word}, {shown.meaning.toLowerCase()}
                </b>
                · {shown.size}
              </p>
              <p className="text-sm text-soft">{shown.stack.join(", ")}</p>
              {/* A button, not a second link: the schedule holds the piece's one link. */}
              <button
                type="button"
                onClick={() => open(shown.slug)}
                className={buttonClass({
                  className: cn("justify-self-start", piece && "max-sm:hidden"),
                })}
              >
                Cut it open <span className="sr-only">: {shown.name}</span>
                <span aria-hidden>→</span>
              </button>
            </div>
          ) : null}
        </div>

        <fieldset className="grid gap-2">
          <legend className="caps">Show the pieces cut from</legend>
          <div className="mt-2 flex flex-wrap gap-2">
            {FILTERS.map((f) => (
              <label
                key={f.label}
                className="flex min-h-11 cursor-pointer items-center gap-2 rounded-[2px] px-3 shadow-[inset_0_0_0_1px_var(--color-line-strong)] has-checked:shadow-[inset_0_0_0_1.5px_var(--color-ink)] has-focus-visible:outline-2 has-focus-visible:outline-cut"
              >
                <input
                  type="radio"
                  name="material"
                  checked={only === f.value}
                  onChange={() => setOnly(f.value)}
                  className="sr-only"
                />
                {f.value ? (
                  <i
                    aria-hidden
                    className={cn(
                      "h-2.5 w-3.5 border border-piece-edge",
                      SWATCH[f.value]
                    )}
                  />
                ) : null}
                <span className="text-sm">{f.label}</span>
              </label>
            ))}
          </div>
        </fieldset>
      </aside>

      <div
        data-only={only ?? undefined}
        onFocus={(e) => choose(rowOf(e.target))}
        onPointerOver={(e) => {
          const slug = rowOf(e.target);
          if (slug) setHovered(`piece:${slug}`);
        }}
        onPointerOut={(e) => {
          const slug = rowOf(e.target);
          if (slug && rowOf(e.relatedTarget) !== slug)
            clearHovered(`piece:${slug}`);
        }}
        className="mq-schedule min-w-0 lg:col-span-8 lg:mt-6"
      >
        {children}
      </div>
    </div>
  );
}
