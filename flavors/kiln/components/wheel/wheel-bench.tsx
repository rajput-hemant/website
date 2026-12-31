"use client";

import * as React from "react";
import { ThrowAgain } from "@/flavors/kiln/components/catalogue/throw-again";
import {
  HandleHint,
  LookInside,
} from "@/flavors/kiln/components/vessel/look-inside";
import { Stage } from "@/flavors/kiln/components/vessel/stage";
import { cn, cssVars } from "@/flavors/kiln/lib/utils";
import { wallAt } from "@/flavors/kiln/lib/vessel/cut";
import type { GlazeId } from "@/flavors/kiln/lib/vessel/glaze";

export type BenchTile = {
  material: string;
  parts: number;
  glaze: GlazeId;
  glazeName: string;
  /** What the tile reads out when chosen, drawn on the server. */
  reading: React.ReactNode;
  /** The tile drawn on the server (TestTileArt), so it ships as markup. */
  art: React.ReactNode;
};

export type CutFigures = {
  wall: number;
  base: number;
  lip: number;
  depth: number;
  /** The widest radius and the lip's, mm. */
  outer: number;
  rim: number;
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
  ownArt,
  tiles,
  figures,
}: {
  board: string;
  name: string;
  ownGlaze: string;
  ownArt: React.ReactNode;
  tiles: readonly BenchTile[];
  figures: CutFigures;
}) {
  const [cut, setCut] = React.useState(0);
  const [chosen, setChosen] = React.useState(-1);
  // A dragged wire fires many inputs a frame; the stage takes the latest.
  const drawn = React.useDeferredValue(cut);
  const id = React.useId();
  const tile = tiles[chosen];
  const percent = Math.round(cut * 100);
  // The wall and lip as the wire meets them: thicker on a slant, true at the axis.
  const d = (figures.outer + 2) * (1 - cut);
  const wall = wallAt(figures.outer, figures.wall, d);
  const lip = wallAt(figures.rim, figures.lip, d);
  // Short of the hollow the wire passes through clay only; short of the
  // lip's radius it has not met the lip at all.
  const solid = d >= figures.outer - figures.wall;
  const wallText = solid ? `${wall} mm, solid` : `${wall} mm`;
  const cutText =
    percent === 0
      ? "Whole, not cut"
      : percent === 100
        ? `Cut through the middle: wall ${wall} mm, base ${figures.base} mm`
        : `Cut ${percent} percent of the way in: the wall reads ${wall} mm${solid ? ", solid clay, short of the hollow" : ""}`;

  return (
    <div className="bench">
      <figure className="bench-stage m-0">
        <Stage
          board={board}
          route="project"
          dipped={tile ? tile.glaze : null}
          cut={drawn}
          className="mx-auto w-full max-w-[min(100%,calc((100svh-16rem)*0.8))]"
        >
          <div className="pointer-events-none absolute inset-x-0 top-0 z-20 flex items-start justify-between p-3 sm:p-4">
            <p className="label" aria-hidden>
              On the wheel
            </p>
            {/* Both buttons' height from the start: the second arrives with
                the live pot and moves nothing. */}
            <div className="pointer-events-auto flex min-h-22 flex-col items-end">
              <ThrowAgain />
              <LookInside />
            </div>
          </div>
          {percent === 0 ? (
            <HandleHint className="absolute inset-x-0 bottom-0 z-20 flex h-[11.5%] items-center justify-center px-3" />
          ) : null}
          {percent > 0 ? (
            <dl
              aria-hidden
              data-stage-caption
              className="pointer-events-none absolute inset-x-0 bottom-0 z-20 grid h-[11.5%] grid-cols-[auto_auto] content-center justify-center gap-x-6 gap-y-0 px-3 sm:flex sm:flex-wrap sm:items-center sm:gap-x-5"
            >
              {[
                ["Wall", wallText],
                ["Base", `${figures.base} mm`],
                ["Lip", lip > 0 ? `${lip} mm` : ""],
                ["Depth", `${figures.depth} mm`],
              ]
                .filter(([, text]) => text !== "")
                .map(([term, text]) => (
                  <div key={term} className="flex items-baseline gap-1.5">
                    <dt className="label">{term}</dt>
                    <dd className="text-sm figures">{text}</dd>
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
              : `Wall ${wallText}, base ${figures.base} mm`}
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
            {ownArt}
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
              {t.art}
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
            {tile.reading}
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
