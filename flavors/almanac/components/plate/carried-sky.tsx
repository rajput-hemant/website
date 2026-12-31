"use client";

import * as React from "react";
import { carriedDate, figureFor } from "@/flavors/almanac/lib/almanac-date";
import { choose, skyStore } from "@/flavors/almanac/lib/scene/sky-store";
import { cn } from "@/flavors/almanac/lib/utils";

type Figure = { slug: string; name: string; year: number | null };

const subscribe = (change: () => void) => skyStore.subscribe(change);
const chosenNow = () => skyStore.getState().chosen;
const chosenOnServer = () => null;

/**
 * One almanac, one date, on Home: when another instrument set a date this
 * visit, the plate turns to the figure of that year (the dome, live or
 * still, follows the plate's choice) and this line says so, with the way
 * back. A fresh load has no date, so the server's page and the hydrated
 * one agree and the line is not there.
 */
export function CarriedSky({
  figures,
  aim,
  className,
}: {
  figures: readonly Figure[];
  /** The figure the plate is centred on by default. */
  aim: string | null;
  className?: string;
}) {
  const [carried] = React.useState(() => {
    const date = carriedDate("dome");
    const figure = date ? figureFor(figures, date.year) : null;
    return date && figure && figure.slug !== aim ? { date, figure } : null;
  });
  const [back, setBack] = React.useState(false);
  const chosen = React.useSyncExternalStore(
    subscribe,
    chosenNow,
    chosenOnServer
  );
  React.useEffect(() => {
    // After the plate's own reset (its effect runs first, as it comes first).
    if (carried) choose(carried.figure.slug);
  }, [carried]);
  // Once the reader picks another figure, the line has said its piece.
  const away = back || (chosen !== null && chosen !== carried?.figure.slug);
  if (!carried || away) return null;
  const home = figures.find((f) => f.slug === aim);
  return (
    <p
      data-carried=""
      data-print="hide"
      className={cn("italic-serif text-[1rem] text-faint", className)}
    >
      Turned to <span className="text-ink">{carried.figure.name}</span>, the
      figure of {carried.figure.year}
      {carried.figure.year === Math.floor(carried.date.year)
        ? ", for "
        : ", the nearest to "}
      {carried.date.label}, the date set on the {carried.date.from}.{" "}
      {home ? (
        <button
          type="button"
          onClick={() => {
            choose(null);
            setBack(true);
          }}
          className="inline-flex min-h-11 items-center text-ink underline decoration-accent underline-offset-[0.2em] fine:hover:text-accent"
        >
          Back to {home.name}
        </button>
      ) : null}
    </p>
  );
}
