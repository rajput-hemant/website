"use client";

import * as React from "react";
import { ThrowAgain } from "@/flavors/kiln/components/catalogue/throw-again";
import { Stage } from "@/flavors/kiln/components/vessel/stage";
import { cn, cssVars } from "@/flavors/kiln/lib/utils";
import type { GlazeId } from "@/flavors/kiln/lib/vessel/glaze";

import { TestTileArt } from "./test-tile";

export type BenchTile = {
  material: string;
  parts: number;
  glaze: GlazeId;
  glazeName: string;
  quotes: string[];
};

export type CutFigures = {
  wall: number;
  base: number;
  lip: number;
  depth: number;
};

/**
 * The wheel: the pot on the stage (drag sideways to spin it), the cutting
 * wire that draws a half-section through it, and the glaze test tiles, one
 * per material in the stack. Choosing a tile dips the pot in that glaze and
 * reads out what the maker's notes say about the material. Every control is
 * native: a range for the wire, a radio group for the tiles.
 */
export function WheelBench({
  board,
  name,
  ownGlaze,
  ownGlazeId,
  tiles,
  figures,
}: {
  board: string;
  name: string;
  ownGlaze: string;
  ownGlazeId: GlazeId;
  tiles: readonly BenchTile[];
  figures: CutFigures;
}) {
  const [cut, setCut] = React.useState(0);
  const [chosen, setChosen] = React.useState(-1);
  const id = React.useId();
  const tile = tiles[chosen];
  const percent = Math.round(cut * 100);
  const cutText =
    percent === 0
      ? "Whole, not cut"
      : percent === 100
        ? `Cut through the middle: wall ${figures.wall} mm, base ${figures.base} mm`
        : `Cut ${percent} percent of the way in`;

  return (
    <div className="bench">
      <figure className="bench-stage m-0">
        <Stage
          board={board}
          route="project"
          dipped={tile ? tile.glaze : null}
          cut={cut}
          className="mx-auto w-full max-w-[min(100%,calc((100svh-19rem)*0.8))]"
        >
          <div className="pointer-events-none absolute inset-x-0 top-0 z-20 flex items-start justify-between p-3 sm:p-4">
            <p className="label" aria-hidden>
              On the wheel
            </p>
            <div className="pointer-events-auto">
              <ThrowAgain />
            </div>
          </div>
          {percent > 0 ? (
            <dl
              aria-hidden
              className="pointer-events-none absolute inset-x-0 bottom-0 z-20 flex h-[11.5%] flex-wrap items-center justify-center gap-x-5 gap-y-0 px-3"
            >
              {[
                ["Wall", figures.wall],
                ["Base", figures.base],
                ["Lip", figures.lip],
                ["Depth", figures.depth],
              ].map(([term, mm]) => (
                <div key={term} className="flex items-baseline gap-1.5">
                  <dt className="label">{term}</dt>
                  <dd className="text-sm figures">{mm} mm</dd>
                </div>
              ))}
            </dl>
          ) : null}
        </Stage>
        <figcaption className="sr-only">
          {name}, drawn from its catalogue data. {cutText}.{" "}
          {tile
            ? `Dipped in ${tile.glazeName} from the ${tile.material} test tile.`
            : `In its own glaze, ${ownGlaze}.`}
        </figcaption>
      </figure>

      <div className="bench-wire grid gap-1">
        <div className="flex items-baseline justify-between gap-4">
          <label htmlFor={`${id}-wire`} className="label text-ink">
            The cutting wire
          </label>
          <output htmlFor={`${id}-wire`} className="text-sm text-soft figures">
            {percent === 0
              ? "Drag to cut a half-section"
              : `Wall ${figures.wall} mm, base ${figures.base} mm`}
          </output>
        </div>
        <input
          id={`${id}-wire`}
          type="range"
          min={0}
          max={100}
          step={1}
          value={percent}
          aria-valuetext={cutText}
          onChange={(e) => setCut(Number(e.currentTarget.value) / 100)}
          className="wire-range"
          style={cssVars({ "--cut": `${percent}%` })}
        />
      </div>

      <fieldset className="bench-tiles min-w-0">
        <legend className="label text-ink">
          Glaze test tiles <span aria-hidden>·</span> the stack, in parts
        </legend>
        <div className="tile-rack mt-3">
          <label className="tile-pick">
            <input
              type="radio"
              name={`${id}-tile`}
              checked={chosen === -1}
              onChange={() => setChosen(-1)}
              className="sr-only"
            />
            <TestTileArt glaze={ownGlazeId} seed={0} className="tile-art" />
            <span className="tile-name">Its own glaze</span>
            <span className="tile-parts">{ownGlaze}</span>
          </label>
          {tiles.map((t, i) => (
            <label key={t.material} className="tile-pick">
              <input
                type="radio"
                name={`${id}-tile`}
                checked={chosen === i}
                onChange={() => setChosen(i)}
                className="sr-only"
              />
              <TestTileArt
                glaze={t.glaze}
                seed={i * 7 + 3}
                className="tile-art"
              />
              <span className="tile-name">{t.material}</span>
              <span className="tile-parts">
                {t.parts} <span className="sr-only">parts of 100</span>
                <span aria-hidden>pt</span>
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      <div
        aria-live="polite"
        className={cn("bench-reading", tile && "is-dipped")}
      >
        {tile ? (
          <>
            <p className="label">
              {t(tile)} <span aria-hidden>·</span> dipped in{" "}
              {tile.glazeName.toLowerCase()}
            </p>
            {tile.quotes.length > 0 ? (
              <blockquote className="mt-2 grid gap-2">
                {tile.quotes.map((quote) => (
                  <p
                    key={quote}
                    className="font-display text-[1.25rem] leading-snug"
                  >
                    &ldquo;{quote}&rdquo;
                  </p>
                ))}
              </blockquote>
            ) : (
              <p className="mt-2 text-soft">
                The maker&apos;s notes do not name {tile.material}; it is{" "}
                {tile.parts} parts of the hundred in this glaze.
              </p>
            )}
          </>
        ) : (
          <p className="text-soft">
            Choose a tile to dip the pot in it and read what the notes say about
            that material. The pot&apos;s own glaze is {ownGlaze.toLowerCase()}.
          </p>
        )}
      </div>
    </div>
  );
}

const t = (tile: BenchTile) => `${tile.material}, ${tile.parts} parts of 100`;
