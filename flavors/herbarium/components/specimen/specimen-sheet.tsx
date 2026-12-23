"use client";

import * as React from "react";
import { LazySceneLoader } from "@/flavors/herbarium/components/scene/lazy-scene-loader";
import {
  authority,
  epithetMeaning,
  phenologyWords,
  roman,
  seasons,
  type SheetData,
} from "@/flavors/herbarium/lib/herbarium";
import {
  plateOfBoard,
  type PlateDrawing,
} from "@/flavors/herbarium/lib/specimen/plate";
import { sow } from "@/flavors/herbarium/lib/specimen/sow";
import { cn } from "@/flavors/herbarium/lib/utils";

import { sceneStore, useSceneStore } from "@/lib/scene/store";
import { useSiteIdentity } from "@/components/semantic/identity/site-identity";
import { useMotionOn } from "@/components/semantic/use-root-data";

import { Barcode } from "./barcode";
import { Plate } from "./plate";

/**
 * A mounted herbarium sheet: the plant in the middle, the label card in the
 * lower right, the accession stamp, a scale bar of one season and the
 * barcode. The plant is the static plate until the live scene takes over
 * the same box (the scene frames itself to the plate's own viewBox, so the
 * handoff does not move a line). Without motion the scene never loads.
 */
export function SpecimenSheet({
  sheet,
  flora,
  route,
  compact = false,
  scene = true,
  className,
}: {
  /** False for a sheet beside another live view: the plate stays flat. */
  scene?: boolean;
  sheet: SheetData;
  /** "Flora of Mathura", from the profile. */
  flora: string;
  route: string;
  /** Smaller type and no barcode, for a sheet beside a long list. */
  compact?: boolean;
  className?: string;
}) {
  const { name: collector, initials } = useSiteIdentity();
  const motion = useMotionOn();
  const live = useSceneStore((s) => s.live);
  const drawing = plateOfBoard(sheet.board);
  const words = phenologyWords[sheet.phenology];
  const id = React.useId();

  React.useLayoutEffect(() => {
    if (scene) sceneStore.setState({ board: sheet.board });
  }, [scene, sheet.board]);

  return (
    <figure
      aria-labelledby={`${id}-name`}
      aria-describedby={`${id}-desc`}
      className={cn(
        "sheet @container relative m-0 grid p-[clamp(1rem,0.6rem+1.4vw,2rem)]",
        className
      )}
    >
      <div className="flex items-start justify-between gap-4">
        <p className="label">
          Herbarium {initials}
          <span className="max-sm:hidden">
            <span aria-hidden> &middot; </span>
            {flora}
          </span>
        </p>
        <p className="label text-ink">Tab. {roman(sheet.n)}</p>
      </div>

      <div
        data-scene-slot={scene ? "" : undefined}
        data-scene-board={scene ? sheet.board : undefined}
        className={cn(
          "relative mx-auto mt-2 w-full",
          compact ? "aspect-[5/6]" : "aspect-[4/5]"
        )}
      >
        <div
          data-scene-poster
          aria-hidden
          className="absolute inset-0 transition-opacity duration-(--duration-ui)"
        >
          {drawing ? <Plate drawing={drawing} /> : null}
        </div>
        {motion && scene ? <LazySceneLoader route={route} /> : null}
        {motion && scene && live ? (
          <button
            type="button"
            onClick={sow}
            className="absolute top-0 right-0 z-20 min-h-11 px-2 label text-soft underline decoration-line-strong underline-offset-[0.35em] fine:hover:text-accent fine:hover:decoration-accent"
          >
            Sow again
          </button>
        ) : null}
      </div>

      <p aria-hidden className="mt-2 flex items-center gap-3 label">
        {drawing ? (
          <span
            className="relative h-1.5 shrink-0 border-x border-b border-ink"
            style={{ width: scaleWidth(drawing, compact ? 6 / 5 : 5 / 4) }}
          >
            <span className="absolute bottom-0 left-1/2 h-1 w-px bg-ink" />
          </span>
        ) : null}
        Scale: one season
      </p>

      <p id={`${id}-desc`} className="sr-only">
        A drawing of a plant grown from the project&rsquo;s data:{" "}
        {epithetMeaning(sheet.epithet)}, {words.word.toLowerCase()} (
        {words.meaning.toLowerCase()}), {seasons(sheet.age)} of growth, and the
        nodes on its stem counted from the {sheet.stack} technologies in its
        stack.
      </p>

      <figcaption
        className={cn(
          "mt-4 grid items-end gap-4",
          compact ? "grid-cols-1" : "sm:grid-cols-[auto_minmax(0,1fr)]"
        )}
      >
        <div
          className={cn(
            "flex items-end gap-4",
            compact
              ? "order-2 justify-between"
              : "max-sm:order-2 max-sm:justify-between sm:grid sm:justify-items-start"
          )}
        >
          <p className="stamp">
            <span>{sheet.accession}</span>
            <span>Herb. {initials}</span>
          </p>
          {compact ? null : (
            <div className="grid gap-1">
              <Barcode code={sheet.accession} />
              <p className="label">{sheet.accession.replace(" ", "")}</p>
            </div>
          )}
        </div>

        <div
          data-label-card
          className="border border-line-strong bg-raise px-4 py-3 sm:min-w-[19rem] sm:justify-self-end"
        >
          <p className="label">Herbarium of {collector}</p>
          <p
            id={`${id}-name`}
            className={cn(
              "mt-1.5 leading-tight",
              compact ? "text-lead" : "text-h3"
            )}
          >
            <span className="binomial">
              {sheet.genus} {sheet.epithet}
            </span>{" "}
            <span className="text-sm text-soft">{authority(initials)}</span>
          </p>
          <dl className="mt-2.5 grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-0.5 text-sm">
            <dt className="label leading-[1.6]">Common name</dt>
            <dd>{sheet.name}</dd>
            <dt className="label leading-[1.6]">Collected</dt>
            <dd className="figures">
              {sheet.year ?? "Undated"}, {seasons(sheet.age)}
            </dd>
            <dt className="label leading-[1.6]">Phenology</dt>
            <dd>
              {words.word}{" "}
              <span className="text-soft">({words.meaning.toLowerCase()})</span>
            </dd>
          </dl>
        </div>
      </figcaption>
    </figure>
  );
}

/**
 * One season at the plant's own scale, as a CSS width. The slot is the
 * sheet's full content width (100cqw) and `ratio` times as tall, and the
 * plate meets it like SVG's `xMidYMid meet`, so its scale is the smaller of
 * the two fits.
 */
function scaleWidth(drawing: PlateDrawing, ratio: number): string {
  const [, , w = 1, h = 1] = drawing.viewBox.split(" ").map(Number);
  const share = Math.min(drawing.season / w, (ratio * drawing.season) / h);
  return `${(share * 100).toFixed(2)}cqw`;
}
